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
      if (res.status < 400) {
        console.log(`✔ ${name} — HTTP ${res.status} en ${ms} ms`);
      } else {
        await notify(`🔴 Urukais KLick: ${name} responde HTTP ${res.status} (${url})`);
      }
    } catch (e) {
      await notify(`🔴 Urukais KLick: ${name} NO responde (${e.name}) en ${Date.now() - t0} ms — ${url}`);
    }
  }
  fs.writeFileSync(
    'monitor-log.json',
    JSON.stringify({ checkedAt: new Date().toISOString(), sites: sites.length }, null, 2)
  );
  console.log('✔ Comprobación completada (resumen en monitor-log.json)');
}

run();
