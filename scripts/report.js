// Módulo 8: Informes para clientes
// Uso: node scripts/report.js informe.json informe-cliente.html [historial-monitor.json] [informe-anterior.json]
// El 4º argumento también puede ser directamente la auditoría anterior (se detecta por su formato).
// Acepta el JSON de scripts/audit.js ({score, summary, results:[{file, issues}]})
// o un JSON manual: {client, project, scores:{Rendimiento:85,...}, notes}
const fs = require('fs');
const path = require('path');

const [, , input = 'informe.json', output = 'informe-cliente.html'] = process.argv;
const monitorPath = process.argv[4] || null;
// Auditoría anterior (módulo 13): 5º argumento, o el 4º si tiene formato de auditoría
function tryLoadAudit(p) {
  try {
    const d = JSON.parse(fs.readFileSync(p, 'utf8'));
    return d && !Array.isArray(d) && Array.isArray(d.results) ? d : null;
  } catch { return null; }
}
let prevAudit = monitorPath ? tryLoadAudit(monitorPath) : null;
if (!prevAudit && process.argv[5]) prevAudit = tryLoadAudit(process.argv[5]);
let monitor = null;
if (monitorPath && !prevAudit) {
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

let summaryLine = '';
if (Array.isArray(data.results)) {
  // Formato del auditor (módulo 2)
  const refFile = ((data.results.find((r) => /(^|\/)index\.html$/i.test(r.file || '')) || data.results[0]) || {}).file || '';
  const refDir = String(refFile).replace(/[\\/][^\\/]*$/, '');
  const refBase = refDir.split(/[\\/]/).filter((x) => x && x !== '.').pop();
  if (refBase) project = refBase;
  const relFile = (f) => (refDir && String(f).startsWith(refDir) ? String(f).slice(refDir.length + 1) : f);
  summaryLine = `<p><b>Puntuación:</b> ${data.score ?? '—'}/100 · <b>Páginas:</b> ${data.pages ?? data.results.length}</p>`;
  rows = data.results.flatMap((r) =>
      r.issues.length
        ? r.issues.map(
            (i) => `<tr><td>⚠️</td><td>${esc(relFile(r.file))}: ${esc(i.message)}</td><td>${esc(i.category)}</td></tr>`
          )
        : [`<tr><td>✅</td><td>${esc(relFile(r.file))}: sin hallazgos</td><td>—</td></tr>`]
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

let evolution = '';
if (prevAudit && Array.isArray(data.results) && typeof data.score === 'number' && typeof prevAudit.score === 'number') {
  const norm = (m) => String(m || '').replace(/(?:\/[\w.\-]+){2,}/g, (x) => '/' + x.split('/').pop()).replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
  const keySet = (a) => new Set((a.results || []).flatMap((r) => (r.issues || []).map((i) => `${path.basename(String(r.file || ''))}|${i.category || ''}|${norm(i.message)}`)));
  const oldKeys = keySet(prevAudit), newKeys = keySet(data);
  const resolvedN = [...oldKeys].filter((k) => !newKeys.has(k)).length;
  const addedN = [...newKeys].filter((k) => !oldKeys.has(k)).length;
  const persistentN = [...newKeys].filter((k) => oldKeys.has(k)).length;
  const totalOld = (prevAudit.results || []).reduce((a, r) => a + (r.issues || []).length, 0);
  const totalNew = (data.results || []).reduce((a, r) => a + (r.issues || []).length, 0);
  const delta = data.score - prevAudit.score;
  const cats = [...new Set([...Object.keys(prevAudit.summary || {}), ...Object.keys(data.summary || {})])];
  const catRows = cats.map((c) => `<tr><td>${esc(c)}</td><td>${(prevAudit.summary || {})[c] || 0}</td><td>${(data.summary || {})[c] || 0}</td></tr>`).join('');
  evolution = `<h2>📈 Evolución desde la auditoría anterior</h2><p>Puntuación: <b>${prevAudit.score}/100 → ${data.score}/100 (${delta > 0 ? '+' : ''}${delta})</b> · Avisos: ${totalOld} → ${totalNew}</p>${cats.length ? `<table><tr><th>Categoría</th><th>Antes</th><th>Ahora</th></tr>${catRows}</table>` : ''}<p>✅ Se resolvieron <b>${resolvedN}</b> aviso(s) · 🆕 Aparecieron <b>${addedN}</b> nuevo(s) · 🔁 Siguen <b>${persistentN}</b> de la pasada anterior.</p>`;
}

const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Informe ${esc(project)} — Urukais KLick</title>
<style>body{font-family:system-ui;max-width:820px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#221b4d}h1{color:#6d28d9}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:.5rem}.rbar{height:12px;background:#ede9fe;border-radius:99px}.rbar i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#ec4899);border-radius:99px}@media print{*{print-color-adjust:exact;-webkit-print-color-adjust:exact}body{margin:0;padding:0;color:#000}h2{break-after:avoid}table{break-inside:avoid}}</style>
</head>
<body>
<h1>📊 Informe de proyecto web</h1>
<p>${data.client ? `<b>Cliente:</b> ${esc(client)}<br>` : ''}<b>Proyecto:</b> ${esc(project)}<br><b>Fecha:</b> ${new Date().toLocaleDateString('es-ES')}</p>
${summaryLine}<table><tr><th></th><th>Comprobación</th><th>Categoría / detalle</th></tr>
${rows}
</table>
${monitor ? `<h2>📡 Estado según el monitor</h2><p>Comprobaciones registradas: <b>${monitor.total}</b></p><table><tr><th>Sitio</th><th>Uptime</th><th>Incidencias</th></tr>${Object.entries(monitor.byUrl).map(([u, s]) => `<tr><td>${esc(u)}</td><td>${s.total ? Math.round((s.ok / s.total) * 100) : '—'}%</td><td>${s.down}</td></tr>`).join('')}</table>${monitor.incidents.length ? `<p>Últimas incidencias:</p><ul>${monitor.incidents.map((i) => `<li>${esc(i.at || '')} — ${esc(i.name || i.url || '')} ${i.status ? '(HTTP ' + i.status + ')' : '(sin respuesta)'}</li>`).join('')}</ul>` : '<p>Sin incidencias registradas. ✅</p>'}` : `<h2>📡 Monitorización</h2><p>Sin datos de monitorización todavía: este informe se ha generado solo con la auditoría de la web. Activa el monitor (módulo 7) para registrar la disponibilidad del sitio y recibir alertas ante caídas.</p>`}
${evolution}
${(() => {
  const totalBytes = (data.results || []).reduce((a, r) => a + (r.bytes || 0), 0);
  if (!totalBytes) return '';
  const kb = Math.round(totalBytes / 1024);
  const badge = kb <= 300 ? '🌿 Web Ligera / Bajo Consumo' : kb <= 800 ? '🍃 Web Equilibrada' : '🐘 Web Pesada: optimiza imágenes y JS';
  return `<h2>⚖️ Presupuesto de peso</h2><p>Peso total del HTML analizado: <b>${kb} KB</b> · Insignia: <b>${badge}</b></p>`;
})()}
${(() => {
  const issues = (data.results || []).flatMap((r) => r.issues || []);
  const has = (re) => !issues.some((i) => re.test(i.message));
  const card = (estado, titulo, que, por, evidencia, tecnico) => `<div style="border:1px solid #ddd;border-radius:12px;padding:1rem;margin:.6rem 0"><p><b>${estado} · ${titulo}</b></p><p>${que}</p><p><i>Para tu negocio:</i> ${por}</p><p><i>Evidencia:</i> ${evidencia}</p><p><small>Técnico: ${tecnico}</small></p></div>`;
  const cards = [
    card(has(/llms\.txt/) ? 'Activado' : 'Recomendado', 'Guía oficial de su web para asistentes de IA',
      'Hemos preparado un resumen ordenado de su empresa y sus páginas principales para que los asistentes de IA la entiendan sin inventar datos.',
      'Cuando un cliente pregunte a una IA por su sector, es más probable que aparezcan sus páginas clave con la información correcta.',
      `${(data.results || []).length} página(s) analizadas; se excluyen páginas internas o sin valor comercial.`, 'llms.txt'),
    card(has(/JSON-LD|datos estructurados/) ? 'Activado' : 'Recomendado', 'Etiquetas de contexto para destacar en Google',
      'Hemos etiquetado sus contenidos para que los buscadores sepan exactamente qué tipo de página es cada una.',
      'Mejora la presentación en resultados enriquecidos (nombre, descripción, fechas) y la confianza para hacer clic.',
      'Datos coincidentes con el contenido visible, sin información inventada.', 'JSON-LD (Schema.org)'),
    card(has(/Speculation/) ? 'Activado' : 'Recomendado', 'Navegación instantánea entre secciones',
      'El navegador prepara las páginas más probables antes del clic, para que saltar entre secciones se sienta inmediato.',
      'Menos esperas en móvil y menos abandono por impaciencia, sin tocar formularios ni zonas sensibles.',
      'Precarga activa en rutas principales; acciones sensibles excluidas.', 'Speculation Rules'),
  ];
  return `<h2>👁️ Visibilidad inteligente y velocidad de navegación</h2><p>Preparación para buscadores e inteligencia artificial: facilita que le encuentren y que navegar se sienta inmediato. Es una base técnica óptima y una ventaja competitiva; no garantiza posiciones concretas en rankings.</p>${cards.join('')}`;
})()}
<h2>✅ Recomendaciones automáticas (Core Web Vitals 2026)</h2>
<ul>${recommendations.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
${notes ? `<h2>Notas</h2><p>${esc(notes)}</p>` : ''}
<p><small>Generado con Urukais KLick · Manuel Casimiro Carrasco</small></p>
</body>
</html>
`;

fs.writeFileSync(output, html);
console.log(`✔ Informe creado: ${output}`);
