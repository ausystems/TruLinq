/* `npm run dev`: the API (tsx server/dev.ts, embedded Postgres) and Vite together, one Ctrl-C stops both.
   WEB_PORT and API_PORT move them off 5180 and 5190 when another checkout already holds those ports; Vite's /api proxy
   (vite.config.js) reads API_PORT too, so the two always find each other. */
import { spawn } from 'node:child_process';
const opts = { stdio: 'inherit', shell: true, env: process.env };
const webPort = Number(process.env.WEB_PORT || 5180);
const api = spawn('npx tsx server/dev.ts', opts);
const web = spawn(`npx vite --port ${webPort} --strictPort`, opts);
const stop = () => { api.kill('SIGINT'); web.kill('SIGINT'); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
web.on('exit', (code) => { api.kill('SIGINT'); process.exit(code ?? 0); });
api.on('exit', (code) => { if (code && code !== 0) { web.kill('SIGINT'); process.exit(code); } });
