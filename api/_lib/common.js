// Gemeinsame Helfer für die Serverless Functions (/api/anfrage, /api/widerruf).
// Dateien mit führendem Unterstrich unter /api werden von Vercel nicht als eigene Function ausgeliefert.
import nodemailer from 'nodemailer'

export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

export function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(JSON.stringify(body))
}

export function clientIp(req) {
  const xf = req.headers['x-forwarded-for']
  return (typeof xf === 'string' ? xf.split(',')[0].trim() : '') || req.socket?.remoteAddress || 'unknown'
}

// Best-effort-Speicher; bei Serverless pro Instanz. Für harte Limits zusätzlich Vercel Firewall nutzen.
export function createRateLimiter({ max, windowMs }, message) {
  const hits = new Map()
  return function check(ip) {
    const now = Date.now()
    const list = (hits.get(ip) || []).filter((t) => now - t < windowMs)
    if (list.length >= max) {
      hits.set(ip, list)
      throw new HttpError(429, message)
    }
    list.push(now)
    hits.set(ip, list)
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  }
}

export const clean = (v, max = 200) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
    .slice(0, max)
export const oneLine = (v, max = 200) => clean(v, max).replace(/[\r\n\t]+/g, ' ')

export const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i
export const PHONE_RE = /^\+?[0-9 ()/\-.]{6,25}$/

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export function smtpConfig() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_FROM || !MAIL_TO) return null
  const port = Number(SMTP_PORT || 587)
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465
  return { host: SMTP_HOST, port, secure, user: SMTP_USER, pass: SMTP_PASS, from: MAIL_FROM, to: MAIL_TO }
}

export function createTransport(cfg) {
  return nodemailer.createTransport({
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
}

// Tabelle für Mails: Zeilen [Bezeichnung, Wert] als Text und HTML (escaped).
export function mailTable(rows) {
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n')
  const html =
    '<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">' +
    rows.map(([k, v]) => `<tr><td style="color:#555;vertical-align:top"><b>${esc(k)}</b></td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('') +
    '</table>'
  return { text, html }
}
