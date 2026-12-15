// Ende-zu-Ende-Test der Widerrufsfunktion (§ 356a BGB) gegen einen lokalen SMTP-Testserver.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { SMTPServer } from 'smtp-server'
import { simpleParser } from 'mailparser'

const mails = []
let smtp, api, base

const valid = (over = {}) => ({
  name: 'Erika Musterfrau', email: 'erika@example.com', vertrag: 'Stromvermittlung, Musterweg 1 <b>x</b>', datum: '01.12.2026',
  nachricht: '', website: '', startedAt: Date.now() - 10000, ...over,
})
async function post(body, ip = String(Math.random()), ctype = 'application/json') {
  const r = await fetch(base, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': ctype, 'x-forwarded-for': ip } })
  return { status: r.status, body: await r.json() }
}

before(async () => {
  smtp = new SMTPServer({
    authOptional: false, disabledCommands: ['STARTTLS'], allowInsecureAuth: true,
    onAuth: (a, s, cb) => (a.username === 'u' && a.password === 'p' ? cb(null, { user: 1 }) : cb(new Error('bad auth'))),
    onData: (stream, s, cb) => simpleParser(stream).then((m) => { mails.push(m); cb() }),
  })
  await new Promise((r) => smtp.listen(2527, '127.0.0.1', r))
  Object.assign(process.env, {
    SMTP_HOST: '127.0.0.1', SMTP_PORT: '2527', SMTP_SECURE: 'false', SMTP_REQUIRE_TLS: 'false',
    SMTP_USER: 'u', SMTP_PASS: 'p', MAIL_FROM: 'Test <from@example.com>', MAIL_TO: 'to@example.com',
  })
  const { default: handler } = await import('../api/widerruf.js')
  api = http.createServer(handler)
  await new Promise((r) => api.listen(0, r))
  base = `http://127.0.0.1:${api.address().port}/api/widerruf`
})
after(() => { api.close(); smtp.close() })

test('gültiger Widerruf geht an MAIL_TO, Eingangsbestätigung mit Datum/Uhrzeit an den Kunden (BCC MAIL_TO)', async () => {
  mails.length = 0
  const r = await post(valid())
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.equal(r.body.ok, true)
  assert.equal(r.body.bestaetigt, true)
  assert.match(r.body.eingang, /^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}:\d{2} Uhr$/)
  assert.equal(mails.length, 2)
  const [intern, conf] = mails
  assert.equal(intern.to.text, 'to@example.com')
  assert.equal(intern.replyTo.text, 'erika@example.com')
  assert.match(intern.subject, /^Widerruf/)
  assert.ok(intern.html.includes('&lt;b&gt;x&lt;/b&gt;'), 'HTML wird escaped')
  assert.ok(intern.text.includes('Vertrag / Anfrage: Stromvermittlung'))
  assert.equal(conf.to.text, 'erika@example.com')
  assert.match(conf.subject, /Eingangsbestätigung/)
  assert.ok(conf.text.includes(r.body.eingang), 'Bestätigung enthält Datum und Uhrzeit des Eingangs')
  assert.ok(conf.text.includes('Name: Erika Musterfrau'))
})

test('Pflichtangaben nach § 356a Abs. 2 werden geprüft', async () => {
  const r = await post(valid({ name: 'X', email: 'kein-mail', vertrag: '' }))
  assert.equal(r.status, 422)
  assert.deepEqual(Object.keys(r.body.fields).sort(), ['email', 'name', 'vertrag'])
})

test('Honeypot: Bot bekommt Erfolg, es wird nichts versendet', async () => {
  mails.length = 0
  const r = await post(valid({ website: 'http://spam' }))
  assert.equal(r.status, 200)
  assert.equal(mails.length, 0)
})

test('zu schnelles Absenden und falscher Content-Type werden abgelehnt', async () => {
  assert.equal((await post(valid({ startedAt: Date.now() }))).status, 400)
  assert.equal((await post('name=x', undefined, 'application/x-www-form-urlencoded')).status, 415)
  assert.equal((await post('{kaputt')).status, 400)
})

test('doppelter Widerruf innerhalb kurzer Zeit wird erkannt', async () => {
  const v = valid({ name: 'Doppel Test', email: 'doppel@example.com' })
  assert.equal((await post(v)).status, 200)
  assert.equal((await post(v)).status, 429)
})

test('Rate-Limit pro IP', async () => {
  const ip = '10.9.9.9'
  let last
  for (let i = 0; i < 6; i++) last = await post(valid({ name: `Rate Test${i}`, vertrag: `Vertrag ${i}` }), ip)
  assert.equal(last.status, 429)
})

test('nur POST erlaubt', async () => {
  const r = await fetch(base)
  assert.equal(r.status, 405)
})
