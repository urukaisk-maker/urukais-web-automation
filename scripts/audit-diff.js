// Módulo 13: Comparativa y frescura entre auditorías
// Uso: node scripts/audit-diff.js <informe-nuevo.json> [informe-anterior.json] [--carpeta <proyecto>] [--out informe] [--json] [--dias=30]
// - Compara dos informes de scripts/audit.js: variación de puntuación, avisos por categoría e incidencias
//   resueltas / nuevas / persistentes (identidad: página + categoría + mensaje normalizado).
// - Frescura (--carpeta): antigüedad de los artefactos (informes, sitemap.xml, robots.txt, llms.txt,
//   structured-data.json, informe-cliente.html, bundle-report.json) frente al archivo del proyecto más
//   reciente; un artefacto anterior a la última modificación o con más de --dias días se marca desactualizado.
// - Resumen para el cliente en lenguaje de negocio (sin promesas de rankings).
// - --out genera .json/.md/.html según la extensión; --json imprime el informe por stdout.
const fs = require('fs');
const path = require('path');

const { checkNode } = require('./lib/check-env');
checkNode();

const args = process.argv.slice(2);
const positional = args.filter((a) => !a.startsWith('--'));
const newPath = positional[0] || null;
const prevPath = positional[1] || null;
const carpetaArg = args.find((a) => a.startsWith('--carpeta='));
const carpetaIdx = args.indexOf('--carpeta');
const carpeta = carpetaArg ? carpetaArg.slice('--carpeta='.length) : (carpetaIdx > -1 ? args[carpetaIdx + 1] : null);
const outEq = args.find((a) => a.startsWith('--out='));
const outIdx = args.indexOf('--out');
const outBase = outEq ? outEq.slice('--out='.length) : (outIdx > -1 ? args[outIdx + 1] : null);
const asJson = args.includes('--json');
const diasArg = args.find((a) => a.startsWith('--dias='));
const dias = diasArg ? Math.max(1, parseInt(diasArg.slice('--dias='.length), 10) || 30) : 30;

if (!newPath) {
  console.error('❌ Falta el informe de auditoría actual.');
  console.error('   Uso: node scripts/audit-diff.js <informe-nuevo.json> [informe-anterior.json] [--carpeta <proyecto>]');
  console.error('   Genera los informes con: node scripts/audit.js <carpeta> --out informe');
  process.exit(1);
}
function loadAudit(p, label) {
  let data;
  try { data = JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch { console.error(`❌ No se pudo leer ${label} "${p}".`); process.exit(1); }
  if (!Array.isArray(data.results) || typeof data.score !== 'number') {
    console.error(`❌ "${p}" no es un informe de scripts/audit.js (se espera {score, results}).`);
    process.exit(1);
  }
  return data;
}
const nuevo = loadAudit(newPath, 'el informe actual');
const anterior = prevPath ? loadAudit(prevPath, 'el informe anterior') : null;

const normalizeMsg = (m) => String(m || '')
  .replace(/(?:\/[\w.\-]+){2,}/g, (x) => '/' + x.split('/').pop())
  .replace(/\d+/g, '#')
  .replace(/\s+/g, ' ')
  .trim();
function collect(audit) {
  const map = new Map();
  for (const r of audit.results) {
    const base = path.basename(String(r.file || ''));
    for (const i of r.issues || []) {
      const key = `${base}|${i.category || ''}|${normalizeMsg(i.message)}`;
      const prev = map.get(key);
      if (prev) prev.count++;
      else map.set(key, { file: base, category: i.category || '', message: i.message, count: 1 });
    }
  }
  return map;
}
const totalIssues = (a) => (a.results || []).reduce((acc, r) => acc + (r.issues || []).length, 0);

let resueltas = [], nuevas = [], persistentes = [];
let categorias = {};
if (anterior) {
  const oldMap = collect(anterior), newMap = collect(nuevo);
  for (const [k, v] of oldMap) if (!newMap.has(k)) resueltas.push(v);
  for (const [k, v] of newMap) {
    if (!oldMap.has(k)) nuevas.push(v);
    else persistentes.push({ ...v, antes: oldMap.get(k).count });
  }
  const cats = new Set([...Object.keys(anterior.summary || {}), ...Object.keys(nuevo.summary || {})]);
  for (const c of cats) categorias[c] = { antes: (anterior.summary || {})[c] || 0, ahora: (nuevo.summary || {})[c] || 0 };
}
const scoreDelta = anterior ? nuevo.score - anterior.score : null;

/* ---------- Frescura de artefactos ---------- */
const isArtifact = (base) =>
  /^(informe|audit).*\.(json|md|html)$/i.test(base) ||
  ['sitemap.xml', 'robots.txt', 'llms.txt', 'structured-data.json', 'informe-cliente.html', 'bundle-report.json'].includes(base);
function frescura(dir) {
  const root = path.resolve(dir);
  const files = [];
  (function walk(d, rel) {
    for (const name of fs.readdirSync(d).sort()) {
      if (name === 'node_modules' || name === '.git') continue;
      const full = path.join(d, name);
      const r = rel ? `${rel}/${name}` : name;
      const st = fs.statSync(full);
      if (st.isDirectory()) walk(full, r);
      else files.push({ rel: r, base: name, mtime: st.mtime });
    }
  })(root, '');
  const sources = files.filter((f) => !isArtifact(f.base));
  const newest = sources.reduce((a, f) => (f.mtime > a.mtime ? f : a), sources[0] || { mtime: new Date(0), rel: '—' });
  const now = Date.now();
  return files.filter((f) => isArtifact(f.base))
    .sort((a, b) => b.mtime - a.mtime)
    .map((f) => {
      const edadDias = Math.floor((now - f.mtime.getTime()) / 86400000);
      const stale = f.mtime < newest.mtime || edadDias > dias;
      return { archivo: f.rel, fecha: f.mtime.toISOString().slice(0, 10), edadDias, estado: stale ? 'desactualizado' : 'fresco' };
    });
}
let frescos = null;
if (carpeta) {
  if (!fs.existsSync(carpeta) || !fs.statSync(carpeta).isDirectory()) {
    console.error(`❌ No se encontró la carpeta del proyecto "${carpeta}".`);
    process.exit(1);
  }
  frescos = frescura(carpeta);
}

/* ---------- Resumen para el cliente ---------- */
const resumen = [];
if (anterior) {
  const d = scoreDelta;
  resumen.push(d > 0 ? `La puntuación de la web subió de ${anterior.score} a ${nuevo.score} (+${d} puntos) desde la revisión anterior.`
    : d < 0 ? `La puntuación bajó de ${anterior.score} a ${nuevo.score} (${d} puntos) desde la revisión anterior: conviene revisar qué cambió.`
    : `La puntuación se mantiene en ${nuevo.score}/100 respecto a la revisión anterior.`);
  if (resueltas.length) resumen.push(`Se corrigieron ${resueltas.length} aviso(s) que ya no aparecen.`);
  if (nuevas.length) resumen.push(`Han aparecido ${nuevas.length} aviso(s) nuevo(s) que conviene atender cuanto antes.`);
  if (persistentes.length) resumen.push(`Siguen pendientes ${persistentes.length} aviso(s) conocidos; priorizarlos es lo más rentable.`);
  if (!resueltas.length && !nuevas.length && !persistentes.length) resumen.push('Sin avisos en ninguna de las dos pasadas: la web está limpia. ✅');
} else {
  resumen.push(`Puntuación actual: ${nuevo.score}/100 con ${totalIssues(nuevo)} aviso(s). Guarda este informe y compáralo con el siguiente para ver la evolución.`);
}
if (frescos) {
  const stale = frescos.filter((f) => f.estado === 'desactualizado');
  if (stale.length) resumen.push(`Ojo con la frescura: ${stale.map((f) => f.archivo).join(', ')} puede estar desactualizado tras los últimos cambios del proyecto; regenéralo (módulos 9, 11, 12) antes de entregar.`);
  else if (frescos.length) resumen.push('Los artefactos generados (informes, sitemap, llms.txt) están al día con el proyecto. ✅');
}

const report = {
  generatedAt: new Date().toISOString(),
  nuevo: { score: nuevo.score, pages: nuevo.pages ?? (nuevo.results || []).length, generatedAt: nuevo.generatedAt || null, avisos: totalIssues(nuevo) },
  anterior: anterior ? { score: anterior.score, pages: anterior.pages ?? (anterior.results || []).length, generatedAt: anterior.generatedAt || null, avisos: totalIssues(anterior) } : null,
  scoreDelta,
  categorias,
  resueltas, nuevas, persistentes,
  frescura: frescos,
  resumen,
};

if (outBase) {
  if (outBase.endsWith('.md')) {
    const catRows = Object.entries(categorias).map(([c, v]) => `| ${c} | ${v.antes} | ${v.ahora} | ${v.ahora - v.antes > 0 ? '+' : ''}${v.ahora - v.antes} |`).join('\n');
    const list = (arr) => arr.length ? arr.map((i) => `- [${i.category}] ${i.file}: ${i.message}`).join('\n') : '- (ninguna)';
    const fresRows = frescos ? frescos.map((f) => `| ${f.archivo} | ${f.fecha} | ${f.edadDias} d | ${f.estado} |`).join('\n') : '';
    fs.writeFileSync(outBase, `# 📊 Comparativa de auditorías — Urukais KLick\n\nPuntuación: **${anterior ? `${anterior.score} → ${nuevo.score} (${scoreDelta > 0 ? '+' : ''}${scoreDelta})` : `${nuevo.score}/100`}** · Avisos: ${anterior ? `${totalIssues(anterior)} → ${totalIssues(nuevo)}` : totalIssues(nuevo)}\n\n## Resumen para el cliente\n${resumen.map((r) => `- ${r}`).join('\n')}\n${anterior ? `\n## Por categoría\n| Categoría | Antes | Ahora | Cambio |\n|---|---|---|---|\n${catRows}\n\n## ✅ Resueltas\n${list(resueltas)}\n\n## 🆕 Nuevas\n${list(nuevas)}\n\n## 🔁 Persistentes\n${list(persistentes)}\n` : ''}${frescos ? `\n## 🕒 Frescura de artefactos\n| Artefacto | Fecha | Edad | Estado |\n|---|---|---|---|\n${fresRows}\n` : ''}`);
  } else if (outBase.endsWith('.html') || outBase.endsWith('.htm')) {
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const list = (arr) => arr.length ? `<ul>${arr.map((i) => `<li>[${esc(i.category)}] ${esc(i.file)}: ${esc(i.message)}</li>`).join('')}</ul>` : '<p>(ninguna)</p>';
    fs.writeFileSync(outBase, `<!DOCTYPE html>\n<html lang="es"><head><meta charset="UTF-8"><title>Comparativa de auditorías — Urukais KLick</title><style>body{font-family:system-ui;max-width:820px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#221b4d}h1{color:#6d28d9}h2{color:#6d28d9}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:.5rem;text-align:left}</style></head><body><h1>📊 Comparativa de auditorías</h1><p><b>Puntuación:</b> ${anterior ? `${anterior.score} → ${nuevo.score} (${scoreDelta > 0 ? '+' : ''}${scoreDelta})` : `${nuevo.score}/100`} · <b>Avisos:</b> ${anterior ? `${totalIssues(anterior)} → ${totalIssues(nuevo)}` : totalIssues(nuevo)}</p><h2>Resumen para el cliente</h2><ul>${resumen.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>${anterior ? `<h2>✅ Resueltas</h2>${list(resueltas)}<h2>🆕 Nuevas</h2>${list(nuevas)}<h2>🔁 Persistentes</h2>${list(persistentes)}` : ''}${frescos ? `<h2>🕒 Frescura</h2><table><tr><th>Artefacto</th><th>Fecha</th><th>Edad</th><th>Estado</th></tr>${frescos.map((f) => `<tr><td>${esc(f.archivo)}</td><td>${f.fecha}</td><td>${f.edadDias} d</td><td>${f.estado}</td></tr>`).join('')}</table>` : ''}<p><small>Generado con Urukais KLick · módulo 13</small></p></body></html>\n`);
  } else {
    fs.writeFileSync(`${outBase}.json`, JSON.stringify(report, null, 2) + '\n');
  }
}

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log('📊 Comparativa de auditorías (módulo 13)');
  console.log(`   Actual: ${nuevo.score}/100 · ${totalIssues(nuevo)} aviso(s)${anterior ? ` · Anterior: ${anterior.score}/100 · ${totalIssues(anterior)} aviso(s)` : ''}`);
  if (anterior) {
    const arrow = scoreDelta > 0 ? '📈' : scoreDelta < 0 ? '📉' : '➡️';
    console.log(`   ${arrow} Variación: ${anterior.score} → ${nuevo.score} (${scoreDelta > 0 ? '+' : ''}${scoreDelta})`);
    console.log('\n🧩 Por categoría (antes → ahora):');
    for (const [c, v] of Object.entries(categorias)) console.log(`   ${v.ahora < v.antes ? '✔' : v.ahora > v.antes ? '✘' : '·'} ${c}: ${v.antes} → ${v.ahora}`);
    const show = (label, arr) => {
      console.log(`\n${label} (${arr.length})`);
      if (!arr.length) console.log('   (ninguna)');
      for (const i of arr.slice(0, 15)) console.log(`   - [${i.category}] ${i.file}: ${i.message}${i.count > 1 ? ` ×${i.count}` : ''}`);
      if (arr.length > 15) console.log(`   … y ${arr.length - 15} más`);
    };
    show('✅ Resueltas', resueltas);
    show('🆕 Nuevas', nuevas);
    show('🔁 Persistentes', persistentes);
  } else {
    console.log('\nℹ️ Sin auditoría anterior: pasa un segundo informe para ver la evolución (resueltas/nuevas/persistentes).');
  }
  if (frescos) {
    console.log('\n🕒 Frescura de artefactos:');
    if (!frescos.length) console.log('   (sin artefactos generados en la carpeta)');
    for (const f of frescos) console.log(`   ${f.estado === 'fresco' ? '✔' : '⚠️'} ${f.archivo} — ${f.fecha} (${f.edadDias} d) · ${f.estado}`);
  }
  console.log('\n📝 Resumen para el cliente:');
  for (const r of resumen) console.log(`   ${r}`);
  if (outBase) console.log(`\n📄 Informe escrito: ${outBase.endsWith('.md') || outBase.endsWith('.html') || outBase.endsWith('.htm') ? outBase : outBase + '.json'}`);
}
