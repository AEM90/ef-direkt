/**
 * POST /api/anfrage  (Vercel Serverless Function, Node.js runtime)
 *
 * Nimmt das multipart/form-data-Formular entgegen, validiert alles serverseitig,
 * prüft Uploads (Typ, Größe, Magic-Bytes) und versendet die Anfrage ausschließlich
 * per SMTP (nodemailer). Zugangsdaten kommen nur aus Umgebungsvariablen.
 *
 * Wichtig: Vercel begrenzt den Request-Body von Serverless Functions auf 4,5 MB.
 * Deshalb liegt das Upload-Limit standardmäßig bei 4 MB gesamt.
 */
import Busboy from 'busboy'
import nodemailer from 'nodemailer'
import { createHash } from 'node:crypto'

const MAX_TOTAL_BYTES = Math.floor(Number(process.env.UPLOAD_MAX_TOTAL_MB || 4) * 1024 * 1024)
const MAX_FILES = 5
const MIN_FILL_SECONDS = 4 // schneller als das ist kein Mensch
const MAX_AGE_SECONDS = 60 * 60 * 24
const RATE_LIMIT = { max: 5, windowMs: 60 * 60 * 1000 } // pro IP und Stunde
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000

const ALLOWED_FILES = {
  pdf: { mimes: ['application/pdf'], magic: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-' },
  jpg: { mimes: ['image/jpeg'], magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  jpeg: { mimes: ['image/jpeg'], magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  png: {
    mimes: ['image/png'],
    magic: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
}

const CONTACT_METHODS = ['telefon', 'email', 'whatsapp']
const ENERGY_TYPES = ['strom', 'gas']

// Best-effort-Speicher; bei Serverless pro Instanz. Für harte Limits zusätzlich Vercel Firewall nutzen.
const hits = new Map()
const recent = new Map()

class HttpError extends Error {
  constructor(status, message, fields) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(JSON.stringify(body))
}

function clientIp(req) {
  const xf = req.headers['x-forwarded-for']
  return (typeof xf === 'string' ? xf.split(',')[0].trim() : '') || req.socket?.remoteAddress || 'unknown'
}

function checkRateLimit(ip) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_LIMIT.windowMs)
  if (list.length >= RATE_LIMIT.max) {
    hits.set(ip, list)
    throw new HttpError(429, 'Es wurden zu viele Anfragen von Ihrer Verbindung gesendet. Bitte versuchen Sie es später erneut.')
  }
  list.push(now)
  hits.set(ip, list)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_LIMIT.windowMs)) hits.delete(k)
}

function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const len = Number(req.headers['content-length'] || 0)
    if (len > MAX_TOTAL_BYTES + 256 * 1024) {
      return reject(new HttpError(413, `Die Dateien sind zu groß. Insgesamt sind höchstens ${MAX_TOTAL_BYTES / 1024 / 1024} MB erlaubt.`))
    }
    const ctype = req.headers['content-type'] || ''
    if (!ctype.toLowerCase().startsWith('multipart/form-data')) {
      return reject(new HttpError(415, 'Ungültiges Anfrageformat.'))
    }
    let bb
    try {
      bb = Busboy({
        headers: req.headers,
        limits: { files: MAX_FILES, fileSize: MAX_TOTAL_BYTES, fields: 40, fieldSize: 8 * 1024, parts: 60 },
      })
    } catch {
      return reject(new HttpError(400, 'Ungültige Anfrage.'))
    }
    const fields = {}
    const files = []
    let failed = null
    bb.on('field', (name, val, info) => {
      if (info.valueTruncated) failed = failed || new HttpError(400, 'Ein Eingabefeld ist zu lang.')
      fields[name] = val
    })
    bb.on('file', (name, stream, info) => {
      const chunks = []
      stream.on('data', (c) => chunks.push(c))
      stream.on('limit', () => {
        failed = failed || new HttpError(413, `Eine Datei ist zu groß. Insgesamt sind höchstens ${MAX_TOTAL_BYTES / 1024 / 1024} MB erlaubt.`)
      })
      stream.on('end', () => {
        const buffer = Buffer.concat(chunks)
        if (info.filename || buffer.length) files.push({ filename: info.filename || '', mimeType: info.mimeType, buffer })
      })
    })
    bb.on('filesLimit', () => {
      failed = failed || new HttpError(400, `Es sind höchstens ${MAX_FILES} Dateien erlaubt.`)
    })
    bb.on('error', () => reject(new HttpError(400, 'Die Anfrage konnte nicht gelesen werden.')))
    bb.on('close', () => (failed ? reject(failed) : resolve({ fields, files })))
    req.pipe(bb)
  })
}

const clean = (v, max = 200) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
    .slice(0, max)
const oneLine = (v, max = 200) => clean(v, max).replace(/[\r\n\t]+/g, ' ')

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i
const PHONE_RE = /^\+?[0-9 ()/\-.]{6,25}$/

function validate(f) {
  const errors = {}
  const data = {
    energieart: oneLine(f.energieart, 10).toLowerCase(),
    vorversorger: oneLine(f.vorversorger, 120),
    tarif: oneLine(f.tarif, 120),
    verbrauch: oneLine(f.verbrauch, 12).replace(/[.\s]/g, ''),
    name: oneLine(f.name, 120),
    strasse: oneLine(f.strasse, 120),
    plz: oneLine(f.plz, 5),
    ort: oneLine(f.ort, 80),
    kontaktart: oneLine(f.kontaktart, 12).toLowerCase(),
    telefon: oneLine(f.telefon, 30),
    email: oneLine(f.email, 160),
    whatsapp: oneLine(f.whatsapp, 30),
    weitereTelefon: oneLine(f.weitereTelefon, 30),
    weitereEmail: oneLine(f.weitereEmail, 160),
    nachricht: clean(f.nachricht, 2000),
  }
  if (!ENERGY_TYPES.includes(data.energieart)) errors.energieart = 'Bitte wählen Sie Strom oder Gas.'
  if (!data.vorversorger) errors.vorversorger = 'Bitte nennen Sie Ihren bisherigen Versorger.'
  const kwh = Number(data.verbrauch.replace(',', '.'))
  if (!data.verbrauch || !Number.isFinite(kwh) || kwh < 100 || kwh > 1000000) {
    errors.verbrauch = 'Bitte geben Sie einen Jahresverbrauch in kWh an (100 bis 1.000.000).'
  }
  if (data.name.length < 3 || !data.name.includes(' ')) errors.name = 'Bitte geben Sie Vor- und Nachnamen an.'
  if (data.strasse.length < 3) errors.strasse = 'Bitte geben Sie Straße und Hausnummer an.'
  if (!/^\d{5}$/.test(data.plz)) errors.plz = 'Bitte geben Sie eine fünfstellige Postleitzahl an.'
  if (data.ort.length < 2) errors.ort = 'Bitte geben Sie Ihren Ort an.'
  if (!CONTACT_METHODS.includes(data.kontaktart)) {
    errors.kontaktart = 'Bitte wählen Sie, wie wir Sie erreichen sollen.'
  } else {
    const key = data.kontaktart
    const bad = key === 'email' ? !EMAIL_RE.test(data.email) : !PHONE_RE.test(data[key])
    if (bad) errors[key] = key === 'email' ? 'Bitte geben Sie eine gültige E-Mail-Adresse an.' : 'Bitte geben Sie eine gültige Telefonnummer an.'
  }
  if (data.weitereEmail && !EMAIL_RE.test(data.weitereEmail)) errors.weitereEmail = 'Bitte geben Sie eine gültige E-Mail-Adresse an.'
  if (data.weitereTelefon && !PHONE_RE.test(data.weitereTelefon)) errors.weitereTelefon = 'Bitte geben Sie eine gültige Telefonnummer an.'
  if (f.agb !== 'true') errors.agb = 'Bitte stimmen Sie den AGB zu.'
  if (f.datenschutz !== 'true') errors.datenschutz = 'Bitte bestätigen Sie den Datenschutzhinweis.'
  if ((data.nachricht.match(/https?:\/\/|www\./gi) || []).length > 1) errors.nachricht = 'Bitte entfernen Sie Links aus der Nachricht.'
  return { data, errors }
}

function validateFiles(files) {
  const accepted = []
  let total = 0
  for (const [i, file] of files.entries()) {
    if (!file.buffer.length) continue
    const ext = (file.filename.split('.').pop() || '').toLowerCase()
    const rule = ALLOWED_FILES[ext]
    const label = clean(file.filename, 60) || `Datei ${i + 1}`
    if (!rule || !rule.mimes.includes(String(file.mimeType).toLowerCase()) || !rule.magic(file.buffer)) {
      throw new HttpError(400, `„${label}“ wurde abgelehnt. Erlaubt sind PDF, JPG und PNG.`, { dateien: true })
    }
    total += file.buffer.length
    const safe = file.filename.replace(/^.*[\\/]/, '').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^\.+/, '').slice(-80) || `dokument-${i + 1}.${ext}`
    accepted.push({ filename: safe, content: file.buffer, contentType: rule.mimes[0] })
  }
  if (total > MAX_TOTAL_BYTES) {
    throw new HttpError(413, `Die Dateien sind zu groß. Insgesamt sind höchstens ${MAX_TOTAL_BYTES / 1024 / 1024} MB erlaubt.`, { dateien: true })
  }
  return accepted
}

function smtpConfig() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_FROM || !MAIL_TO) return null
  const port = Number(SMTP_PORT || 587)
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465
  return { host: SMTP_HOST, port, secure, user: SMTP_USER, pass: SMTP_PASS, from: MAIL_FROM, to: MAIL_TO }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function buildMail(d, attachments) {
  const kontakt = { telefon: `Telefon: ${d.telefon}`, email: `E-Mail: ${d.email}`, whatsapp: `WhatsApp: ${d.whatsapp}` }[d.kontaktart]
  const rows = [
    ['Energieart', d.energieart === 'strom' ? 'Strom' : 'Gas'],
    ['Vorversorger', d.vorversorger],
    ['Tarif', d.tarif || '–'],
    ['Jahresverbrauch', `${d.verbrauch} kWh`],
    ['Name', d.name],
    ['Adresse', `${d.strasse}, ${d.plz} ${d.ort}`],
    ['Bevorzugter Kontakt', kontakt],
    ['Weitere Telefonnummer', d.weitereTelefon || '–'],
    ['Weitere E-Mail', d.weitereEmail || '–'],
    ['Anhänge', attachments.length ? attachments.map((a) => `${a.filename} (${Math.round(a.content.length / 1024)} KB)`).join(', ') : 'keine'],
    ['Nachricht', d.nachricht || '–'],
    ['Einwilligungen', 'AGB akzeptiert; Datenschutzhinweis bestätigt'],
  ]
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n')
  const html =
    '<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">' +
    rows.map(([k, v]) => `<tr><td style="color:#555;vertical-align:top"><b>${esc(k)}</b></td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('') +
    '</table>'
  return { text, html }
}

function buildConfirmation(d) {
  const art = d.energieart === 'strom' ? 'Strom' : 'Gas'
  const text = [
    `Guten Tag ${d.name},`,
    '',
    `vielen Dank für Ihre Anfrage (${art}, ${d.verbrauch} kWh Jahresverbrauch). Sie ist bei uns eingegangen, wir melden uns in Kürze bei Ihnen.`,
    '',
    'Bitte antworten Sie bei Rückfragen einfach auf diese E-Mail.',
    '',
    'Ihr Team von Energie & Finanz Direkt',
  ].join('\n')
  const html =
    `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">` +
    `<p>Guten Tag ${esc(d.name)},</p>` +
    `<p>vielen Dank für Ihre Anfrage (${art}, ${esc(d.verbrauch)} kWh Jahresverbrauch). Sie ist bei uns eingegangen, wir melden uns in Kürze bei Ihnen.</p>` +
    `<p>Bitte antworten Sie bei Rückfragen einfach auf diese E-Mail.</p>` +
    `<p>Ihr Team von Energie &amp; Finanz Direkt</p></div>`
  return { text, html }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return send(res, 405, { ok: false, message: 'Methode nicht erlaubt.' })
  }
  try {
    const cfg = smtpConfig()
    if (!cfg) {
      console.error('[anfrage] SMTP-Konfiguration unvollständig (SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO).')
      throw new HttpError(503, 'Der Versand ist derzeit nicht verfügbar. Ihre Anfrage wurde nicht übermittelt. Bitte versuchen Sie es später erneut oder kontaktieren Sie uns direkt.')
    }
    const ip = clientIp(req)
    checkRateLimit(ip)

    const { fields, files } = await parseMultipart(req)

    // Spam: Honeypot und Ausfüllzeit. Bots bekommen eine unauffällige Erfolgsantwort.
    if (fields.website) return send(res, 200, { ok: true, message: 'Vielen Dank! Ihre Anfrage ist bei uns eingegangen.' })
    const age = (Date.now() - Number(fields.startedAt || 0)) / 1000
    if (!Number.isFinite(age) || age < MIN_FILL_SECONDS || age > MAX_AGE_SECONDS) {
      throw new HttpError(400, 'Bitte laden Sie die Seite neu und senden Sie das Formular erneut ab.')
    }

    const { data, errors } = validate(fields)
    if (Object.keys(errors).length) throw new HttpError(422, 'Bitte prüfen Sie Ihre Angaben.', errors)
    const attachments = validateFiles(files)

    const fingerprint = createHash('sha256').update(JSON.stringify([data.name, data.strasse, data.plz, data.verbrauch, data.vorversorger])).digest('hex')
    const now = Date.now()
    if (recent.get(fingerprint) && now - recent.get(fingerprint) < DUPLICATE_WINDOW_MS) {
      throw new HttpError(429, 'Diese Anfrage haben wir soeben erhalten. Bitte senden Sie sie nicht mehrfach ab.')
    }

    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
      requireTLS: !cfg.secure && process.env.SMTP_REQUIRE_TLS !== 'false',
      tls: { minVersion: 'TLSv1.2' },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    })
    const { text, html } = buildMail(data, attachments)
    const replyTo = data.kontaktart === 'email' ? data.email : data.weitereEmail || undefined
    try {
      await transporter.sendMail({
        from: cfg.from,
        to: cfg.to,
        replyTo,
        subject: `Neue Anfrage: ${data.name} (${data.energieart === 'strom' ? 'Strom' : 'Gas'}, ${data.verbrauch} kWh)`,
        text,
        html,
        attachments,
      })
    } catch (err) {
      console.error('[anfrage] SMTP-Versand fehlgeschlagen:', err.code || err.responseCode || err.message)
      throw new HttpError(502, 'Ihre Anfrage konnte technisch nicht zugestellt werden. Bitte versuchen Sie es später erneut oder kontaktieren Sie uns direkt.')
    }
    recent.set(fingerprint, now)

    // Eingangsbestätigung an den Kunden, nur wenn E-Mail als Kontaktweg gewählt wurde.
    // Kopie per BCC an MAIL_TO. Die interne Anfrage ist bereits zugestellt; ein Fehler hier
    // ändert daran nichts und wird nur geloggt.
    if (data.kontaktart === 'email') {
      try {
        const conf = buildConfirmation(data)
        await transporter.sendMail({
          from: cfg.from,
          to: data.email,
          bcc: cfg.to,
          subject: 'Ihre Anfrage bei Energie & Finanz Direkt',
          text: conf.text,
          html: conf.html,
        })
      } catch (err) {
        console.error('[anfrage] Bestätigungsmail fehlgeschlagen:', err.code || err.responseCode || err.message)
      }
    }
    return send(res, 200, { ok: true, message: 'Vielen Dank! Ihre Anfrage ist bei uns eingegangen. Wir melden uns über Ihren bevorzugten Kontaktweg.' })
  } catch (err) {
    if (err instanceof HttpError) return send(res, err.status, { ok: false, message: err.message, fields: err.fields })
    console.error('[anfrage] Unerwarteter Fehler:', err?.message)
    return send(res, 500, { ok: false, message: 'Es ist ein unerwarteter Fehler aufgetreten. Bitte versuchen Sie es später erneut.' })
  }
}

export const config = { api: { bodyParser: false }, maxDuration: 30 }
