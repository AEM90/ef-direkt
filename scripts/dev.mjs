import { spawn } from 'node:child_process'
const run = (cmd, args) => spawn(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' })
const a = run('node', ['scripts/dev-api.mjs'])
const w = run('npx', ['vite'])
const stop = () => { a.kill(); w.kill() }
process.on('SIGINT', stop); process.on('exit', stop)
