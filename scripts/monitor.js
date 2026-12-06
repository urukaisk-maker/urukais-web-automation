// Módulo 7: Monitor de sitios
// Uso: node scripts/monitor.js sites/sites.json
// Alertas Slack: define SLACK_WEBHOOK_URL. Las alertas por correo están pendientes.
const fs = require('fs');

const file = process.argv[2] || 'sites/sites.json';
const sites = JSON.parse(fs.readFileSync(file, 'utf8'));
const webhook = process.env.SLACK_WEBHOOK_URL;

async function notify(msg) {
  console.log(msg);
  if (!webhook) return;
  await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: msg }),
  }).catch(() => {});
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
      results.push({ at: new Date().toISOString(), name, url, ok: res.status < 400, ms });
      if (res.status < 400) {
        console.log(`✔ ${name} — HTTP ${res.status} en ${ms} ms`);
      } else {
        await notify(`🔴 Urukais KLick: ${name} responde HTTP ${res.status} (${url})`);
      }
    } catch (e) {
      results.push({ at: new Date().toISOString(), name, url, ok: false, ms: Date.now() - t0 });
      await notify(`🔴 Urukais KLick: ${name} NO responde (${e.name}) en ${Date.now() - t0} ms — ${url}`);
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

run();
