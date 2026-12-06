// Módulo 2: Auditor de calidad web
// Uso: node scripts/audit.js <carpeta> --out informe
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || '.';
const outIdx = process.argv.indexOf('--out');
const outBase = outIdx > -1 ? process.argv[outIdx + 1] : 'informe';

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

  if (!/<html[^>]*\slang=["'][^"']+["']/i.test(html)) add('accesibilidad', 'Falta el atributo lang en <html>.');
  (html.match(/<img\b[^>]*>/gi) || []).forEach((img) => {
    if (!/\salt=/i.test(img)) add('accesibilidad', `Imagen sin atributo alt: ${img.slice(0, 60)}`);
  });
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) add('accesibilidad', `Se esperaba 1 <h1> y hay ${h1Count}.`);
  if (!/<title>[^<]+<\/title>/i.test(html)) add('seo', 'Falta el <title>.');
  if (!/<meta\s+name=["']description["']/i.test(html)) add('seo', 'Falta la meta descripción.');
  if (!/<meta\s+name=["']viewport["']/i.test(html)) add('rendimiento', 'Falta la meta viewport.');
  return issues;
}

const categories = ['accesibilidad', 'rendimiento', 'seo'];
const results = walk(dir).map((file) => ({ file, issues: checkPage(fs.readFileSync(file, 'utf8')) }));
const all = results.flatMap((r) => r.issues);
const summary = Object.fromEntries(categories.map((c) => [c, all.filter((i) => i.category === c).length]));
const score = Math.max(0, 100 - all.length * 5);

fs.writeFileSync(`${outBase}.json`, JSON.stringify({ generatedAt: new Date().toISOString(), pages: results.length, score, summary, results }, null, 2));

let md = `# Informe de calidad\n\nPáginas analizadas: ${results.length}\n\nPuntuación: **${score}/100**\n\n| Categoría | Hallazgos |\n|---|---|\n`;
categories.forEach((c) => (md += `| ${c} | ${summary[c]} |\n`));
results.forEach((r) => {
  md += `\n## ${path.relative(dir, r.file)}\n`;
  md += r.issues.length ? r.issues.map((i) => `- [${i.category}] ${i.message}`).join('\n') + '\n' : '- Sin hallazgos.\n';
});
fs.writeFileSync(`${outBase}.md`, md);

console.log(`Auditoría lista: ${results.length} página(s), puntuación ${score}/100 → ${outBase}.md`);
