// Ende-zu-Ende-Test des Backends gegen einen lokalen SMTP-Testserver (keine externen Dienste).
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { SMTPServer } from 'smtp-server'
import { simpleParser } from 'mailparser'

const mails = []
let smtp, api, base
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(200, 1)])
const PDF = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(300, 65)])

const valid = (over = {}) => ({
  energieart: 'strom', vorversorger: 'Stadtwerke Test', tarif: 'Basis', verbrauch: '3500',
  name: 'Max Mustermann', strasse: 'Musterweg 1', plz: '12345', ort: 'Musterstadt',
  kontaktart: 'email', email: 'max@example.com', telefon: '', whatsapp: '', weitereTelefon: '', weitereEmail: '', nachricht: 'Hallo <b>Test</b>',
  agb: 'true', datenschutz: 'true', website: '', startedAt: String(Date.now() - 10000), ...over,
})
async function post(fields, files = []) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) fd.append(k, v)
  for (const f of files) fd.append('dateien', new Blob([f.data], { type: f.type }), f.name)
  const r = await fetch(base, { method: 'POST', body: fd, headers: { 'x-forwarded-for': fields._ip || String(Math.random()) } })
  return { status: r.status, body: await r.json() }
}

before(async () => {
  smtp = new SMTPServer({
    authOptional: false, disabledCommands: ['STARTTLS'], allowInsecureAuth: true,
    onAuth: (a, s, cb) => (a.username === 'u' && a.password === 'p' ? cb(null, { user: 1 }) : cb(new Error('bad auth'))),
    onData: (stream, s, cb) => simpleParser(stream).then((m) => { mails.push(m); cb() }),
  })
  await new Promise((r) => smtp.listen(2526, '127.0.0.1', r))
  Object.assign(process.env, {
    SMTP_HOST: '127.0.0.1', SMTP_PORT: '2526', SMTP_SECURE: 'false', SMTP_REQUIRE_TLS: 'false',
    SMTP_USER: 'u', SMTP_PASS: 'p', MAIL_FROM: 'Test <from@example.com>', MAIL_TO: 'to@example.com',
  })
  const { default: handler } = await import('../api/anfrage.js')
  api = http.createServer(handler)
  await new Promise((r) => api.listen(0, r))
  base = `http://127.0.0.1:${api.address().port}/api/anfrage`
})
after(() => { api.close(); smtp.close() })

test('gültige Anfrage mit PDF+PNG wird per SMTP zugestellt (Anhänge, Escaping, Reply-To)', async () => {
  const r = await post(valid(), [{ name: 'Abrechnung 2025.pdf', type: 'application/pdf', data: PDF }, { name: 'foto.png', type: 'image/png', data: PNG }])
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.equal(mails.length, 2)
  const m = mails[0]
  assert.equal(m.to.text, 'to@example.com')
  assert.equal(m.replyTo.text, 'max@example.com')
  assert.equal(m.attachments.length, 2)
  assert.match(m.attachments[0].filename, /^Abrechnung_2025\.pdf$/)
  assert.ok(m.html.includes('&lt;b&gt;Test&lt;/b&gt;'))
  assert.ok(m.text.includes('Jahresverbrauch: 3500 kWh'))
  // Eingangsbestätigung an den Kunden, BCC an MAIL_TO, ohne Anhänge
  const c = mails[1]
  assert.equal(c.to.text, 'max@example.com')
  assert.equal(c.attachments.length, 0)
  assert.match(c.subject, /Ihre Anfrage/)
  assert.ok(!c.text.includes('Abrechnung'))
})
test('Kontaktart Telefon: nur interne Mail, keine Kundenbestätigung', async () => {
  const before = mails.length
  const r = await post(valid({ kontaktart: 'telefon', telefon: '0171 1234567', email: '', name: 'Tel Kunde', strasse: 'Telefonweg 3' }))
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.equal(mails.length, before + 1)
  assert.equal(mails[before].to.text, 'to@example.com')
})
test('Validierung: fehlende Pflichtfelder liefern 422 mit Feldfehlern', async () => {
  const r = await post(valid({ vorversorger: '', plz: '12', agb: 'false', datenschutz: 'false' }))
  assert.equal(r.status, 422)
  for (const k of ['vorversorger', 'plz', 'agb', 'datenschutz']) assert.ok(r.body.fields[k], k)
})
test('Kontaktart E-Mail verlangt gültige E-Mail', async () => {
  const r = await post(valid({ email: 'kaputt' }))
  assert.equal(r.status, 422); assert.ok(r.body.fields.email)
})
test('Upload: falscher Typ / gefälschte Endung wird abgelehnt', async () => {
  let r = await post(valid({ name: 'Eva Beispiel' }), [{ name: 'virus.exe', type: 'application/octet-stream', data: Buffer.from('MZ') }])
  assert.equal(r.status, 400)
  r = await post(valid({ name: 'Eva Beispiel' }), [{ name: 'fake.pdf', type: 'application/pdf', data: Buffer.from('<html>kein pdf</html>') }])
  assert.equal(r.status, 400)
})
test('Upload: zu große Datei -> 413', async () => {
  const r = await post(valid({ name: 'Big Datei' }), [{ name: 'gross.pdf', type: 'application/pdf', data: Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(4.2 * 1024 * 1024)]) }])
  assert.equal(r.status, 413)
})
test('Spam: Honeypot täuscht Erfolg vor, versendet aber nichts', async () => {
  const before = mails.length
  const r = await post(valid({ website: 'http://spam', name: 'Bot Bot' }))
  assert.equal(r.status, 200); assert.equal(mails.length, before)
})
test('Spam: zu schnelles Absenden wird abgelehnt', async () => {
  const r = await post(valid({ startedAt: String(Date.now()), name: 'Fix Fertig' }))
  assert.equal(r.status, 400)
})
test('Mehrfachsendung derselben Anfrage -> 429', async () => {
  const f = valid({ name: 'Doppel Gänger', strasse: 'Doppelweg 2' })
  assert.equal((await post(f)).status, 200)
  assert.equal((await post(f)).status, 429)
})
test('Rate-Limit pro IP', async () => {
  let last
  for (let i = 0; i < 7; i++) last = await post(valid({ name: `Rate Test${i}`, strasse: `Weg ${i}`, _ip: '9.9.9.9' }))
  assert.equal(last.status, 429)
})
test('Falsche SMTP-Zugangsdaten -> kontrollierter 502, kein Erfolg vorgetäuscht', async () => {
  process.env.SMTP_PASS = 'falsch'
  const r = await post(valid({ name: 'Smtp Fehler', strasse: 'Fehlerweg 5' }))
  process.env.SMTP_PASS = 'p'
  assert.equal(r.status, 502); assert.equal(r.body.ok, false)
})
test('Fehlende SMTP-Konfiguration -> 503, kein Erfolg vorgetäuscht', async () => {
  const keep = process.env.MAIL_TO; delete process.env.MAIL_TO
  const r = await post(valid({ name: 'Ohne Config' }))
  process.env.MAIL_TO = keep
  assert.equal(r.status, 503); assert.equal(r.body.ok, false)
})
test('GET wird abgelehnt', async () => {
  assert.equal((await fetch(base)).status, 405)
})
