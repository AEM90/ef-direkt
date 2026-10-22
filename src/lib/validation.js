// Clientseitige Validierung. Spiegelt die serverseitige Prüfung in api/anfrage.js (der Server entscheidet).
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024
export const MAX_FILES = 5
export const ALLOWED_EXT = ['pdf', 'jpg', 'jpeg', 'png']

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i
const PHONE_RE = /^\+?[0-9 ()/\-.]{6,25}$/

export const formatBytes = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`)

export function validateSupply(f) {
  const e = {}
  if (!f.energieart) e.energieart = 'Bitte wählen Sie Strom oder Gas.'
  if (!f.vorversorger.trim()) e.vorversorger = 'Bitte nennen Sie Ihren bisherigen Versorger.'
  const kwh = Number(String(f.verbrauch).replace(/\./g, '').replace(',', '.'))
  if (!String(f.verbrauch).trim()) e.verbrauch = 'Bitte geben Sie Ihren Jahresverbrauch in kWh an.'
  else if (!Number.isFinite(kwh) || kwh < 100 || kwh > 1000000) e.verbrauch = 'Bitte geben Sie eine Zahl zwischen 100 und 1.000.000 kWh an.'
  return e
}

export function validateContact(f, files) {
  const e = {}
  if (f.name.trim().length < 3 || !f.name.trim().includes(' ')) e.name = 'Bitte geben Sie Vor- und Nachnamen an.'
  if (f.strasse.trim().length < 3) e.strasse = 'Bitte geben Sie Straße und Hausnummer an.'
  if (!/^\d{5}$/.test(f.plz.trim())) e.plz = 'Bitte geben Sie eine fünfstellige Postleitzahl an.'
  if (f.ort.trim().length < 2) e.ort = 'Bitte geben Sie Ihren Ort an.'
  if (!f.kontaktart) e.kontaktart = 'Bitte wählen Sie, wie wir Sie erreichen sollen.'
  else if (f.kontaktart === 'email') {
    if (!EMAIL_RE.test(f.email.trim())) e.email = 'Bitte geben Sie eine gültige E-Mail-Adresse an, z. B. name@beispiel.de.'
  } else if (!PHONE_RE.test(f[f.kontaktart].trim())) {
    e[f.kontaktart] = 'Bitte geben Sie eine gültige Telefonnummer an, z. B. 0171 1234567.'
  }
  if (f.weitereEmail.trim() && !EMAIL_RE.test(f.weitereEmail.trim())) e.weitereEmail = 'Bitte geben Sie eine gültige E-Mail-Adresse an.'
  if (f.weitereTelefon.trim() && !PHONE_RE.test(f.weitereTelefon.trim())) e.weitereTelefon = 'Bitte geben Sie eine gültige Telefonnummer an.'
  const fe = validateFiles(files)
  if (fe) e.dateien = fe
  if (!f.agb) e.agb = 'Bitte stimmen Sie den AGB zu.'
  if (!f.datenschutz) e.datenschutz = 'Bitte bestätigen Sie den Datenschutzhinweis, damit wir Ihre Anfrage bearbeiten dürfen.'
  return e
}

export function validateFiles(files) {
  if (files.length > MAX_FILES) return `Bitte laden Sie höchstens ${MAX_FILES} Dateien hoch.`
  const bad = files.find((x) => !ALLOWED_EXT.includes((x.name.split('.').pop() || '').toLowerCase()))
  if (bad) return `„${bad.name}“ hat ein nicht erlaubtes Format. Erlaubt sind PDF, JPG und PNG.`
  const total = files.reduce((s, x) => s + x.size, 0)
  if (total > MAX_TOTAL_BYTES) return `Die Dateien sind zusammen ${formatBytes(total)} groß. Erlaubt sind insgesamt ${formatBytes(MAX_TOTAL_BYTES)}.`
  return ''
}
