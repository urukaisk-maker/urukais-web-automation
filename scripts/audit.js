// Módulo 2: Auditor de calidad web (v2026 · Core Web Vitals)
// Uso: node scripts/audit.js <carpeta> --out informe
const fs = require('fs');
const path = require('path');

const { checkNode } = require('./lib/check-env');
checkNode();
const dir = process.argv[2] || '.';
const outIdx = process.argv.indexOf('--out');
const outBase = outIdx > -1 ? process.argv[outIdx + 1] : 'informe';
const failArg = process.argv.find((a) => a.startsWith('--fail-under='));
const failUnder = failArg ? Number(failArg.split('=')[1]) : null;
const wantLighthouse = process.argv.includes('--lighthouse');

function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    if (e.name === 'node_modules' || e.name.startsWith('.')) return [];
    return e.isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });
}

function checkPage(html) {
  const issues = [];
  const add = (category, message) => issues.push({ category, message });
  const imgs = html.match(/<img\b[^>]*>/gi) || [];

  // --- Accesibilidad ---
  if (!/<html[^>]*\slang=["'][^"']+["']/i.test(html)) add('accesibilidad', 'Falta el atributo lang en <html>.');
  imgs.forEach((img) => {
    if (!/\salt=/i.test(img)) add('accesibilidad', `Imagen sin atributo alt: ${img.slice(0, 60)}`);
  });
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) add('accesibilidad', `Se esperaba 1 <h1> y hay ${h1Count}.`);
  const inputs = html.match(/<input\b[^>]*>/gi) || [];
  inputs.forEach((input) => {
    if (!/\baria-label=/i.test(input) && !/\bid=/i.test(input)) add('accesibilidad', `Input sin label ni aria-label: ${input.slice(0, 60)}`);
  });

  // --- SEO ---
  if (!/<title>[^<]+<\/title>/i.test(html)) add('seo', 'Falta el <title>.');
  if (!/<meta\s+name=["']description["']/i.test(html)) add('seo', 'Falta la meta descripción.');
  if (!/<link\s+[^>]*rel=["']canonical["']/i.test(html)) add('seo', 'Falta el enlace canonical (rel="canonical").');
  if (!/<meta\s+property=["']og:title["']/i.test(html)) add('seo', 'Faltan Open Graph (og:title) para compartir en redes.');
  if (!/<meta\s+name=["']viewport["']/i.test(html)) add('rendimiento', 'Falta la meta viewport.');

  // --- Rendimiento / Core Web Vitals 2026 ---
  // CLS: imágenes sin dimensiones provocan saltos de layout
  imgs.forEach((img) => {
    if (!/\bwidth=/i.test(img) || !/\bheight=/i.test(img)) add('rendimiento', `Imagen sin width/height (riesgo CLS): ${img.slice(0, 60)}`);
  });
  // Formatos modernos AVIF/WebP
  const imgSrcs = imgs.map((i) => (i.match(/\bsrc=["']([^"']+)["']/i) || [])[1] || '');
  const modern = imgSrcs.filter((s) => /\.(avif|webp)(\?|#|$)/i.test(s)).length;
  if (imgs.length && modern === 0) add('rendimiento', 'Ninguna imagen en AVIF/WebP: convierte a AVIF (principal) + WebP (respaldo).');
  // Lazy loading: bien debajo del fold, mal en el hero (LCP)
  const lazy = imgs.filter((i) => /loading=["']lazy["']/i.test(i)).length;
  if (imgs.length && lazy === 0) add('rendimiento', 'Sin loading="lazy": aplica lazy a las imágenes bajo el fold (nunca a la del hero).');
  if (/<img\b[^>]*loading=["']lazy["'][^>]*fetchpriority=["']high["']/i.test(html)) add('rendimiento', 'Imagen del hero con lazy + fetchpriority="high" a la vez: el hero debe cargar eager.');
  // Scripts bloqueantes en el <head> (dañan el LCP)
  const head = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
  (head.match(/<script\b[^>]*>/gi) || []).forEach((s) => {
    if (!/\b(defer|async)\b/i.test(s) && !/type=["']module["']/i.test(s)) add('rendimiento', `Script bloqueante en <head> sin defer/async: ${s.slice(0, 60)}`);
  });
  // Peso JS orientativo: webs con <200KB comprimido aprueban CWV mucho más
  const scripts = (html.match(/<script\b/gi) || []).length;
  if (scripts > 8) add('rendimiento', `Muchos scripts (${scripts}): menos JS = mejor INP. Objetivo: <200KB comprimidos en total.`);

  // --- Buenas prácticas ---
  (html.match(/<a\b[^>]*target=["']_blank["'][^>]*>/gi) || []).forEach((a) => {
    if (!/rel=["'][^"']*noopener/i.test(a)) add('buenas-practicas', `target="_blank" sin rel="noopener": ${a.slice(0, 60)}`);
  });
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) add('buenas-practicas', `IDs duplicados: ${[...new Set(dup)].join(', ')}`);
  if (!/<link\s+[^>]*rel=["']icon["']/i.test(html)) add('buenas-practicas', 'Falta el favicon (link rel="icon").');
  if (!/<meta\s+name=["']theme-color["']/i.test(html)) add('buenas-practicas', 'Falta theme-color (color de la barra del navegador móvil).');

  return issues;
}

const categories = ['accesibilidad', 'rendimiento', 'seo', 'buenas-practicas'];
const results = walk(dir).map((file) => ({ file, issues: checkPage(fs.readFileSync(file, 'utf8')) }));
const all = results.flatMap((r) => r.issues);
const summary = Object.fromEntries(categories.map((c) => [c, all.filter((i) => i.category === c).length]));
const score = Math.max(0, 100 - all.length * 5);

fs.writeFileSync(`${outBase}.json`, JSON.stringify({ generatedAt: new Date().toISOString(), pages: results.length, score, summary, results }, null, 2));

let md = `# Informe de calidad (Urukais KLick 2026)\n\nPáginas analizadas: ${results.length}\n\nPuntuación: **${score}/100**\n\n| Categoría | Hallazgos |\n|---|---|\n`;
categories.forEach((c) => (md += `| ${c} | ${summary[c]} |\n`));
md += `\n## 🎯 Objetivos Core Web Vitals 2026\n\n| Métrica | Bueno | Qué lo mejora |\n|---|---|---|\n| LCP (carga) | ≤ 2,5 s | Hero en AVIF/WebP, sin lazy en el hero, JS/CSS no bloqueantes |\n| INP (interacción) | ≤ 200 ms | Menos de 200KB de JS, tareas cortas, code splitting |\n| CLS (saltos) | ≤ 0,1 | width/height en imágenes, aspect-ratio, fuentes con font-display |\n`;
results.forEach((r) => {
  md += `\n## ${path.relative(dir, r.file)}\n`;
  md += r.issues.length ? r.issues.map((i) => `- [${i.category}] ${i.message}`).join('\n') + '\n' : '- Sin hallazgos.\n';
});
fs.writeFileSync(`${outBase}.md`, md);

// Resumen legible en HTML para compartir con clientes
const escH = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rowsHtml = results.flatMap((r) => r.issues.length
  ? r.issues.map((i) => `<tr><td>⚠️</td><td>${escH(r.file)}: ${escH(i.message)}</td><td>${escH(i.category)}</td></tr>`)
  : [`<tr><td>✅</td><td>${escH(r.file)}: sin hallazgos</td><td>—</td></tr>`]).join('\n');
fs.writeFileSync(`${outBase}.html`, `<!DOCTYPE html>\n<html lang="es"><head><meta charset="UTF-8"><title>Informe de calidad — Urukais KLick</title><style>body{font-family:system-ui;max-width:820px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#221b4d}h1{color:#6d28d9}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:.5rem}</style></head><body><h1>🔍 Informe de calidad</h1><p><b>Puntuación: ${score}/100</b> · Páginas: ${results.length} · ${new Date().toLocaleDateString('es-ES')}</p><table><tr><th></th><th>Hallazgo</th><th>Categoría</th></tr>\n${rowsHtml}\n</table><p><small>Generado con Urukais KLick · Heurísticas rápidas: no sustituye a Lighthouse</small></p></body></html>\n`);

if (wantLighthouse) {
  const { execSync } = require('child_process');
  let lh = false;
  try { execSync('command -v lighthouse', { stdio: 'ignore' }); lh = true; } catch {}
  if (lh) console.log('🔦 Lighthouse detectado: ejecútalo con: lighthouse <url> --output=json --output-path=lighthouse.json');
  else console.log('🔦 Lighthouse no instalado. Auditoría profunda: PageSpeed Insights (pagespeed.web.dev) o instala: npm i -g lighthouse');
}

console.log(`Auditoría lista: ${results.length} página(s), puntuación ${score}/100 → ${outBase}.md (+ .json y .html)`);
if (failUnder !== null && score < failUnder) {
  console.error(`❌ Puntuación ${score} < umbral ${failUnder} (--fail-under): el pipeline debe bloquear el despliegue.`);
  process.exit(1);
}
