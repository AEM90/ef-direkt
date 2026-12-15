/**
 * POST /api/widerruf  (Vercel Serverless Function, Node.js runtime)
 *
 * Elektronische Widerrufsfunktion nach § 356a BGB für Verträge aus der persönlichen Anfrage.
 * - nimmt Name, Angaben zum Vertrag und E-Mail-Adresse für die Eingangsbestätigung entgegen (Abs. 2)
 * - leitet den Widerruf per SMTP an MAIL_TO weiter (dasselbe Postfach wie /api/anfrage)
 * - sendet dem Verbraucher unverzüglich eine Eingangsbestätigung mit Inhalt, Datum und Uhrzeit (Abs. 4)
 * Erwartet JSON (keine Dateien).
 */
import { createHash } from 'node:crypto'
import { HttpError, send, clientIp, createRateLimiter, clean, oneLine, EMAIL_RE, esc, smtpConfig, createTransport, mailTable } from './_lib/common.js'

const MAX_BODY = 32 * 1024
const MIN_FILL_SECONDS = 3
const MAX_AGE_SECONDS = 60 * 60 * 24
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000
const checkRateLimit = createRateLimiter(
  { max: 5, windowMs: 60 * 60 * 1000 },
  'Es wurden zu viele Widerrufe von Ihrer Verbindung gesendet. Bitte versuchen Sie es später erneut oder schreiben Sie uns eine E-Mail.',
)
const recent = new Map()

function readJson(req) {
  return new Promise((resolve, reject) => {
    const ctype = String(req.headers['content-type'] || '').toLowerCase()
    if (!ctype.startsWith('application/json')) return reject(new HttpError(415, 'Ungültiges Anfrageformat.'))
    let size = 0
    const chunks = []
    req.on('data', (c) => {
      size += c.length
      if (size > MAX_BODY) {
        reject(new HttpError(413, 'Die Angaben sind zu lang.'))
        req.destroy()
      } else chunks.push(c)
    })
    req.on('end', () => {
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
        if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error()
        resolve(v)
      } catch {
        reject(new HttpError(400, 'Die Anfrage konnte nicht gelesen werden.'))
      }
    })
    req.on('error', () => reject(new HttpError(400, 'Die Anfrage konnte nicht gelesen werden.')))
  })
}

export function validate(f) {
  const errors = {}
  const data = {
    name: oneLine(f.name, 120),
    email: oneLine(f.email, 160),
    vertrag: clean(f.vertrag, 1000),
    datum: oneLine(f.datum, 40),
    nachricht: clean(f.nachricht, 2000),
  }
  if (data.name.length < 3 || !data.name.includes(' ')) errors.name = 'Bitte geben Sie Vor- und Nachnamen an.'
  if (!EMAIL_RE.test(data.email)) errors.email = 'Bitte geben Sie eine gültige E-Mail-Adresse an. An diese senden wir die Eingangsbestätigung.'
  if (data.vertrag.length < 3) errors.vertrag = 'Bitte geben Sie an, welchen Vertrag bzw. welche Anfrage Sie widerrufen möchten.'
  return { data, errors }
}

export function formatBerlin(date) {
  const d = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
  const t = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(date)
  return `${d}, ${t} Uhr`
}

function rows(d, eingang) {
  return [
    ['Erklärung', 'Hiermit widerrufe ich den von mir abgeschlossenen Vertrag.'],
    ['Name', d.name],
    ['Vertrag / Anfrage', d.vertrag],
    ['Datum des Vertragsschlusses / der Anfrage', d.datum || '–'],
    ['E-Mail für die Eingangsbestätigung', d.email],
    ['Ergänzende Nachricht', d.nachricht || '–'],
    ['Eingang', eingang],
  ]
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return send(res, 405, { ok: false, message: 'Methode nicht erlaubt.' })
  }
  try {
    const cfg = smtpConfig()
    if (!cfg) {
      console.error('[widerruf] SMTP-Konfiguration unvollständig (SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO).')
      throw new HttpError(503, 'Der Versand ist derzeit nicht verfügbar. Ihr Widerruf wurde nicht übermittelt. Bitte senden Sie ihn per E-Mail an uns.')
    }
    checkRateLimit(clientIp(req))
    const fields = await readJson(req)

    if (fields.website) return send(res, 200, { ok: true, message: 'Ihr Widerruf ist bei uns eingegangen.' })
    const age = (Date.now() - Number(fields.startedAt || 0)) / 1000
    if (!Number.isFinite(age) || age < MIN_FILL_SECONDS || age > MAX_AGE_SECONDS) {
      throw new HttpError(400, 'Bitte laden Sie die Seite neu und senden Sie den Widerruf erneut ab.')
    }

    const { data, errors } = validate(fields)
    if (Object.keys(errors).length) throw new HttpError(422, 'Bitte prüfen Sie Ihre Angaben.', errors)

    const fingerprint = createHash('sha256').update(JSON.stringify([data.name, data.email, data.vertrag])).digest('hex')
    const now = Date.now()
    if (recent.get(fingerprint) && now - recent.get(fingerprint) < DUPLICATE_WINDOW_MS) {
      throw new HttpError(429, 'Diesen Widerruf haben wir soeben erhalten. Die Eingangsbestätigung ist an Ihre E-Mail-Adresse unterwegs.')
    }

    const eingang = formatBerlin(new Date(now))
    const table = mailTable(rows(data, eingang))
    const transporter = createTransport(cfg)
    try {
      await transporter.sendMail({
        from: cfg.from,
        to: cfg.to,
        replyTo: data.email,
        subject: `Widerruf (persönliche Anfrage): ${data.name}`,
        text: `Über die Widerrufsfunktion der Website ist ein Widerruf eingegangen.\n\n${table.text}`,
        html: `<p style="font-family:Arial,sans-serif;font-size:14px">Über die Widerrufsfunktion der Website ist ein Widerruf eingegangen.</p>${table.html}`,
      })
    } catch (err) {
      console.error('[widerruf] SMTP-Versand fehlgeschlagen:', err.code || err.responseCode || err.message)
      throw new HttpError(502, 'Ihr Widerruf konnte technisch nicht zugestellt werden. Bitte versuchen Sie es erneut oder senden Sie ihn per E-Mail an uns.')
    }
    recent.set(fingerprint, now)

    // Eingangsbestätigung auf dauerhaftem Datenträger (E-Mail), Kopie per BCC an MAIL_TO.
    let bestaetigt = true
    try {
      await transporter.sendMail({
        from: cfg.from,
        to: data.email,
        bcc: cfg.to,
        subject: 'Eingangsbestätigung Ihres Widerrufs – Energie & Finanz Direkt',
        text: [
          `Guten Tag ${data.name},`,
          '',
          `Ihr Widerruf ist am ${eingang} bei uns eingegangen. Ihre Angaben:`,
          '',
          table.text,
          '',
          'Bitte bewahren Sie diese E-Mail als Nachweis auf.',
          '',
          'Ihr Team von Energie & Finanz Direkt',
        ].join('\n'),
        html:
          `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5"><p>Guten Tag ${esc(data.name)},</p>` +
          `<p>Ihr Widerruf ist am <b>${esc(eingang)}</b> bei uns eingegangen. Ihre Angaben:</p>${table.html}` +
          '<p>Bitte bewahren Sie diese E-Mail als Nachweis auf.</p><p>Ihr Team von Energie &amp; Finanz Direkt</p></div>',
      })
    } catch (err) {
      bestaetigt = false
      console.error('[widerruf] Eingangsbestätigung fehlgeschlagen:', err.code || err.responseCode || err.message)
    }

    return send(res, 200, {
      ok: true,
      eingang,
      bestaetigt,
      daten: { name: data.name, email: data.email, vertrag: data.vertrag, datum: data.datum, nachricht: data.nachricht },
      message: bestaetigt
        ? `Ihr Widerruf ist am ${eingang} bei uns eingegangen. Eine Eingangsbestätigung haben wir an ${data.email} gesendet.`
        : `Ihr Widerruf ist am ${eingang} bei uns eingegangen. Die Bestätigungs-E-Mail konnte nicht versendet werden. Bitte speichern oder drucken Sie diese Seite als Nachweis.`,
    })
  } catch (err) {
    if (err instanceof HttpError) return send(res, err.status, { ok: false, message: err.message, fields: err.fields })
    console.error('[widerruf] Unerwarteter Fehler:', err?.message)
    return send(res, 500, { ok: false, message: 'Es ist ein unerwarteter Fehler aufgetreten. Bitte senden Sie Ihren Widerruf per E-Mail an uns.' })
  }
}

export const config = { api: { bodyParser: false }, maxDuration: 30 }
