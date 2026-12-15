// Lokaler Ersatz für die Vercel Function: node scripts/dev-api.mjs (Port 3001). Liest .env.
import http from 'node:http'
import { existsSync, readFileSync } from 'node:fs'

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1')
  }
}
const { default: anfrage } = await import('../api/anfrage.js')
const { default: widerruf } = await import('../api/widerruf.js')
const port = Number(process.env.API_PORT || 3001)
http
  .createServer((req, res) => (req.url.startsWith('/api/anfrage') ? anfrage(req, res) : req.url.startsWith('/api/widerruf') ? widerruf(req, res) : ((res.statusCode = 404), res.end())))
  .listen(port, () => console.log(`API: http://localhost:${port}/api/anfrage und /api/widerruf`))
