// Rechtstexte: die eigentlichen Texte liegen als einfache HTML-Dateien in diesem Ordner
// (impressum.html, datenschutz.html, agb.html). Firmendaten kommen aus ../company.js.
// Platzhalter im Text: {{inhaber}}, {{strasse}}, {{plz}}, {{ort}}, {{email}}, {{telefon}}, {{ustId}}, {{domain}}, {{firma}}, {{stand}}
import { company } from '../company.js'
import impressum from './impressum.html?raw'
import datenschutz from './datenschutz.html?raw'
import agb from './agb.html?raw'

// Entwurfs-Banner oben auf den Seiten: auf false setzen, sobald die Texte freigegeben sind.
export const SHOW_DRAFT_BANNER = true

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function fill(html) {
  return html.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const v = company[key]
    if (v === undefined) return `<span class="ph">[FEHLT: ${esc(key)}]</span>`
    return String(v).startsWith('[') ? `<span class="ph">${esc(v)}</span>` : esc(v)
  })
}

export const legalPages = {
  '/impressum': { title: 'Impressum', html: fill(impressum) },
  '/datenschutz': { title: 'Datenschutzerklärung', html: fill(datenschutz) },
  '/agb': { title: 'Allgemeine Geschäftsbedingungen', html: fill(agb) },
}
