// Módulo 7: Monitor de sitios
// Uso: node scripts/monitor.js sites/sites.json
// Alertas Slack: define SLACK_WEBHOOK_URL. Las alertas por correo están pendientes.
const fs = require('fs');

const { checkNode } = require('./lib/check-env');
const { loadEnv } = require('./lib/load-env');
checkNode();
loadEnv(); // .env: SLACK_WEBHOOK_URL, WEBHOOK_URL, MONITOR_EMAIL
const fileArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const file = fileArg || 'sites/sites.json';
const sites = JSON.parse(fs.readFileSync(file, 'utf8'));
const webhook = process.env.SLACK_WEBHOOK_URL;
const genericWebhook = process.env.WEBHOOK_URL;
const monitorEmail = process.env.MONITOR_EMAIL;

async function notify(msg, payload = {}) {
  console.log(msg);
  if (webhook) {
    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: msg }),
    }).catch(() => {});
  }
  if (genericWebhook) {
    await fetch(genericWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'urukais-klick-monitor', message: msg, at: new Date().toISOString(), ...payload }),
    }).catch(() => {});
  }
  if (monitorEmail) {
    const line = `${new Date().toISOString()} PARA ${monitorEmail}: ${msg}\n`;
    fs.appendFileSync('alertas-email.log', line);
    try {
      const { execSync } = require('child_process');
      execSync(`command -v sendmail >/dev/null 2>&1 && printf '%s' "$1" | sendmail ${monitorEmail} || command -v mail >/dev/null 2>&1 && echo "$1" | mail -s "Urukais KLick: incidencia" ${monitorEmail} || true`, { shell: '/bin/bash', input: line });
    } catch {}
  }
}

async function run() {
  const results = [];
  for (const site of sites) {
    const url = typeof site === 'string' ? site : site.url;
    const name = typeof site === 'string' ? site : site.name || url;
    const t0 = Date.now();
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 10000);
      const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow' });
      clearTimeout(to);
      const ms = Date.now() - t0;
      results.push({ at: new Date().toISOString(), name, url, ok: res.status < 400, status: res.status, ms });
      if (res.status < 400) {
        console.log(`✔ ${name} — HTTP ${res.status} en ${ms} ms`);
      } else {
        await notify(`🔴 Urukais KLick: ${name} responde HTTP ${res.status} (${url})`, { name, url, status: res.status, ok: false });
      }
    } catch (e) {
      results.push({ at: new Date().toISOString(), name, url, ok: false, ms: Date.now() - t0 });
      await notify(`🔴 Urukais KLick: ${name} NO responde (${e.name}) en ${Date.now() - t0} ms — ${url}`, { name, url, status: null, ok: false });
    }
  }
  let history = [];
  try { history = JSON.parse(fs.readFileSync('monitor-history.json', 'utf8')); } catch {}
  for (const r of results) history.push(r);
  history = history.slice(-500);
  fs.writeFileSync('monitor-history.json', JSON.stringify(history, null, 2));
  const uptime = {};
  for (const s of sites) {
    const url = typeof s === 'string' ? s : s.url;
    const mine = history.filter((h) => h.url === url);
    uptime[url] = mine.length ? Math.round((mine.filter((h) => h.ok).length / mine.length) * 100) : null;
  }
  fs.writeFileSync(
    'monitor-log.json',
    JSON.stringify({ checkedAt: new Date().toISOString(), sites: sites.length, uptime }, null, 2)
  );
  console.log('✔ Comprobación completada (resumen en monitor-log.json, historial en monitor-history.json)');
}

const watchArg = process.argv.find((a) => a.startsWith('--watch'));
if (watchArg) {
  const secs = Math.max(5, Number(watchArg.split('=')[1]) || 60);
  console.log(`📡 Modo continuo: comprobando cada ${secs}s (Ctrl+C para parar)`);
  run();
  setInterval(run, secs * 1000);
} else {
  run(); // comprobación puntual
}
