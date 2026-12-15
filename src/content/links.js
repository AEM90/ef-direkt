// Externe Links des Vertriebspartners (Tarifrechner und Widerruf für dort abgeschlossene Verträge).
// Bewusst ohne Nennung des Anbieters auf der Seite; Pflichtangaben stehen in Datenschutz/AGB.
const CSP_IDENT = '7c2b348fe8fd9c88fb86dec48fd62a0a'

export const calculatorUrls = {
  strom: `https://www.procheck24.de/einsurance/csp/doHomepageEntry.do?cspident=${CSP_IDENT}&p=7`,
  gas: `https://www.procheck24.de/einsurance/csp/doHomepageEntry.do?cspident=${CSP_IDENT}&p=8`,
}

// Widerruf für Verträge, die über „Selbst berechnen“ (Tarifrechner) abgeschlossen wurden.
export const partnerRevocationUrl = `https://www.procheck24.de/tipgeber/resign?resignationType=REVOCATION&crossentry=${CSP_IDENT}`
