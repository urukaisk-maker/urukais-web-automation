// Módulo 8: Informes para clientes
// Uso: node scripts/report.js informe.json informe-cliente.html
// Acepta el JSON de scripts/audit.js ({score, summary, results:[{file, issues}]})
// o un JSON manual: {client, project, scores:{Rendimiento:85,...}, notes}
const fs = require('fs');

const [, , input = 'informe.json', output = 'informe-cliente.html'] = process.argv;
const monitorPath = process.argv[4] || null;
let monitor = null;
if (monitorPath) {
  try {
    const hist = JSON.parse(fs.readFileSync(monitorPath, 'utf8'));
    const rows = Array.isArray(hist) ? hist : [];
    const byUrl = {};
    for (const r of rows) { byUrl[r.url] = byUrl[r.url] || { total: 0, ok: 0, down: 0 }; byUrl[r.url].total++; if (r.ok) byUrl[r.url].ok++; else byUrl[r.url].down++; }
    monitor = { total: rows.length, byUrl, incidents: rows.filter((r) => !r.ok).slice(-5) };
  } catch { console.error(`⚠️  No se pudo leer el historial del monitor: ${monitorPath}`); }
}
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let data;
try {
  data = JSON.parse(fs.readFileSync(input, 'utf8'));
} catch {
  console.error(`No se pudo leer "${input}". Genera primero un informe con scripts/audit.js`);
  process.exit(1);
}

let client = data.client || 'Cliente';
let project = data.project || 'Proyecto web';
let notes = data.notes || '';
let rows = '';

if (Array.isArray(data.results)) {
  // Formato del auditor (módulo 2)
  const first = data.results[0]?.file || project;
  project = first;
  const head = `<p><b>Puntuación:</b> ${data.score ?? '—'}/100 · <b>Páginas:</b> ${data.pages ?? data.results.length}</p>`;
  rows =
    head +
    data.results.flatMap((r) =>
      r.issues.length
        ? r.issues.map(
            (i) => `<tr><td>⚠️</td><td>${esc(r.file)}: ${esc(i.message)}</td><td>${esc(i.category)}</td></tr>`
          )
        : [`<tr><td>✅</td><td>${esc(r.file)}: sin hallazgos</td><td>—</td></tr>`]
    ).join('\n');
} else if (data.scores) {
  // Formato manual
  rows = Object.entries(data.scores)
    .map(
      ([k, v]) =>
        `<tr><td>📊</td><td>${esc(k)}: ${v}/100</td><td><div class="rbar"><i style="width:${v}%"></i></div></td></tr>`
    )
    .join('\n');
} else {
  console.error('Formato no reconocido. Usa el JSON del auditor o {client, project, scores, notes}.');
  process.exit(1);
}

const recommendations = [];
if (data.summary) {
  if (data.summary.rendimiento > 0) recommendations.push('Rendimiento: convierte imágenes a AVIF/WebP con srcset, pon width/height (CLS) y lazy solo bajo el fold; el hero con fetchpriority="high" (LCP ≤ 2,5s).');
  if (data.summary.accesibilidad > 0) recommendations.push('Accesibilidad: revisa alt en imágenes, un único <h1> y etiquetas en formularios.');
  if (data.summary.seo > 0) recommendations.push('SEO: añade title, meta description, canonical y Open Graph.');
  if (data.summary['buenas-practicas'] > 0) recommendations.push('Buenas prácticas: rel="noopener" en target=_blank, favicon y theme-color.');
}
if (data.scores) {
  for (const [k, v] of Object.entries(data.scores)) if (v < 70) recommendations.push(`${k} está en ${v}/100: priorízalo en la siguiente iteración (objetivo ≥ 90).`);
}
if (!recommendations.length) recommendations.push('Sin hallazgos: mantén el presupuesto de rendimiento (<200KB de JS) y vigila con el monitor en cada despliegue.');

const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Informe ${esc(project)} — Urukais KLick</title>
<style>body{font-family:system-ui;max-width:820px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#221b4d}h1{color:#6d28d9}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:.5rem}.rbar{height:12px;background:#ede9fe;border-radius:99px}.rbar i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#ec4899);border-radius:99px}</style>
</head>
<body>
<h1>📊 Informe de proyecto web</h1>
<p><b>Cliente:</b> ${esc(client)}<br><b>Proyecto:</b> ${esc(project)}<br><b>Fecha:</b> ${new Date().toLocaleDateString('es-ES')}</p>
<table><tr><th></th><th>Comprobación</th><th>Categoría / detalle</th></tr>
${rows}
</table>
${monitor ? `<h2>📡 Estado según el monitor</h2><p>Comprobaciones registradas: <b>${monitor.total}</b></p><table><tr><th>Sitio</th><th>Uptime</th><th>Incidencias</th></tr>${Object.entries(monitor.byUrl).map(([u, s]) => `<tr><td>${esc(u)}</td><td>${s.total ? Math.round((s.ok / s.total) * 100) : '—'}%</td><td>${s.down}</td></tr>`).join('')}</table>${monitor.incidents.length ? `<p>Últimas incidencias:</p><ul>${monitor.incidents.map((i) => `<li>${esc(i.at || '')} — ${esc(i.name || i.url || '')} ${i.status ? '(HTTP ' + i.status + ')' : '(sin respuesta)'}</li>`).join('')}</ul>` : '<p>Sin incidencias registradas. ✅</p>'}` : ''}
<h2>✅ Recomendaciones automáticas (Core Web Vitals 2026)</h2>
<ul>${recommendations.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
${notes ? `<h2>Notas</h2><p>${esc(notes)}</p>` : ''}
<p><small>Generado con Urukais KLick · Manuel Casimiro Carrasco</small></p>
</body>
</html>
`;

fs.writeFileSync(output, html);
console.log(`✔ Informe creado: ${output}`);
