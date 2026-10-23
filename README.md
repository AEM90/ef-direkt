# Energie & Finanz Direkt – Website

Vue 3 + Vite (Frontend), Vercel Serverless Function `api/anfrage.js` (Backend, SMTP via nodemailer).

## Lokal
```
npm install
cp .env.example .env   # SMTP-Werte eintragen
npm run dev            # Frontend :5173, API :3001
npm test               # Backend-Tests mit lokalem SMTP-Testserver
```

## Deployment (Vercel)
Repo verbinden, Framework „Vite“. Umgebungsvariablen in Vercel setzen (siehe `.env.example`):
`SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO` (optional `UPLOAD_MAX_TOTAL_MB`).
`MAIL_TO` (intern: `anfrage@ef-direkt.de`) erhält jede Anfrage. Wählt der Kunde E-Mail als Kontaktweg, bekommt er zusätzlich eine Eingangsbestätigung, mit BCC an `MAIL_TO`.
Fehlt etwas, antwortet die API mit 503 und das Formular zeigt einen Fehler – es wird nie ein Erfolg vorgetäuscht.

## Hinweise
- Vercel begrenzt Request-Bodies von Functions auf 4,5 MB → Uploads insgesamt max. 4 MB.
- Rate-Limit/Duplikatschutz sind in-memory (pro Function-Instanz). Für harte Limits zusätzlich Vercel Firewall Rate Limiting aktivieren.
- Platzhalter: Impressum, Datenschutz, AGB, Anschrift/Kontakt im Footer, Porträt und Text „Über uns“ (`src/components/AboutSection.vue`, `LegalPage`/`App.vue`, `SiteFooter.vue`).
