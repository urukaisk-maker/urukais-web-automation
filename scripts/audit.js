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

function checkPage(html, is404 = false) {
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

  // --- SEO ---
  if (!/<title>[^<]+<\/title>/i.test(html)) add('seo', 'Falta el <title>.');
  if (!is404 && !/<meta\s+name=["']description["']/i.test(html)) add('seo', 'Falta la meta descripción.');
  if (!is404 && !/<link\s+[^>]*rel=["']canonical["']/i.test(html)) add('seo', 'Falta el enlace canonical (rel="canonical").');
  if (!is404 && !/<meta\s+property=["']og:title["']/i.test(html)) add('seo', 'Faltan Open Graph (og:title) para compartir en redes.');
  if (!is404 && !/application\/ld\+json/i.test(html)) add('seo', 'Sin datos estructurados JSON-LD (Schema.org): invisibles para agentes IA. Genera con scripts/ai-ready.js');
  [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].forEach((m) => {
    try { JSON.parse(m[1]); } catch { add('seo', 'JSON-LD mal formado (JSON inválido): los buscadores lo ignorarán.'); }
  });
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
    const type = ((s.match(/type=["']([^"']+)["']/i) || [])[1] || '').toLowerCase();
    const isDataBlock = type && !['module', 'text/javascript', 'application/javascript'].includes(type); // ld+json, speculationrules, importmap…
    if (isDataBlock) return;
    if (!/\b(defer|async)\b/i.test(s) && type !== 'module') add('rendimiento', `Script bloqueante en <head> sin defer/async: ${s.slice(0, 60)}`);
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

  // --- LCP: elemento principal tardío/oculto, hero con lazy/prioridad baja, fuentes ---
  const heroImg = imgs.find((i) => /fetchpriority=["']high["']/i.test(i)) || imgs[0] || '';
  if (heroImg && /loading=["']lazy["']/i.test(heroImg)) add('rendimiento', 'La imagen principal (hero) lleva loading="lazy": debe cargar eager (daña el LCP).');
  if (heroImg && /fetchpriority=["']low["']/i.test(heroImg)) add('rendimiento', 'La imagen principal lleva fetchpriority="low": usa "high" en el hero.');
  if (/(<h1[^>]*style="[^"]*opacity:\s*0|<header[^>]*style="[^"]*opacity:\s*0)/i.test(html)) add('rendimiento', 'Elemento principal con opacity:0 (animado/oculto al inicio): puede retrasar el LCP.');
  const fontLinks = [...html.matchAll(/<link[^>]*href=["']([^"']*fonts[^"']*)["'][^>]*>/gi)].map((m) => m[0]);
  const fontOrigins = [...new Set(fontLinks.map((l) => (l.match(/href=["']https?:\/\/([^/\"']+)/i) || [])[1]).filter(Boolean))];
  fontOrigins.forEach((origin) => {
    if (!new RegExp(`rel=["']preconnect["'][^>]*href=["']https?://${origin.replace(/\./g, '\\.')}`, 'i').test(html)) add('rendimiento', `Fuente externa sin preconnect a ${origin}: riesgo de bloqueo tipográfico (LCP).`);
  });
  if (/@font-face/i.test(html) && !/font-display\s*:/i.test(html)) add('rendimiento', '@font-face sin font-display (swap/optional): puede causar saltos de texto (CLS).');
  if (!is404 && !/speculationrules/i.test(html)) add('rendimiento', 'Sin Speculation Rules: precarga/prerender podría hacer la navegación casi instantánea (2026).');
  else {
    const specBlock = (html.match(/<script[^>]*type=["']speculationrules["'][^>]*>([\s\S]*?)<\/script>/i) || [])[1] || '';
    if (/(logout|cart|checkout|login|\/api\/)\s*["']\s*\}\s*\]/i.test(specBlock) && !/"not"/.test(specBlock)) add('rendimiento', 'Speculation Rules apuntan a rutas sensibles sin lista de exclusión: añade cláusulas "not".');
    if (/"prerender"/.test(specBlock) && !/"not"/.test(specBlock)) add('rendimiento', 'Prerender sin exclusiones: limita el prerender a rutas seguras (prefetch por defecto).');
  }

  // --- INP: manejadores pesados, clicables no accesibles, DOM masivo ---
  (html.match(/<[^>]+\son\w+\s*=\s*["'][^"']*(while\s*\(|for\s*\()/gi) || []).forEach((h) => add('rendimiento', `Manejador de evento pesado (bucle síncrono): ${h.slice(0, 60)}`));
  (html.match(/<script[^>]*>([\s\S]*?)<\/script>/gi) || []).forEach((block) => {
    if (/innerHTML\s*\+=/.test(block) && /\b(for|while)\s*\(/.test(block)) add('rendimiento', 'Actualización masiva del DOM (innerHTML en bucle): posible cuello de botella INP.');
  });

  // --- CLS: vídeo/iframe sin dimensiones, banner superior dinámico ---
  (html.match(/<(video|iframe)\b[^>]*>/gi) || []).forEach((el) => {
    if (!/\bwidth=/i.test(el) || !/\bheight=/i.test(el)) add('rendimiento', `Multimedia sin width/height (riesgo CLS): ${el.slice(0, 60)}`);
  });
  const firstBodyChild = html.match(/<body[^>]*>\s*<([a-z0-9]+)([^>]*)>/i);
  if (firstBodyChild && /^(div|section|aside)$/i.test(firstBodyChild[1])) {
    const attrs = firstBodyChild[2] || '';
    if (/(cookie|banner|aviso|promo)/i.test(attrs) || /position:\s*(fixed|sticky)/i.test(attrs)) add('rendimiento', 'Bloque superior dinámico (banner/aviso) que puede empujar el contenido: riesgo de CLS.');
  }

  // --- Accesibilidad: jerarquía, landmarks, teclado, foco ---
  const headingLevels = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  for (let i = 1; i < headingLevels.length; i++) {
    if (headingLevels[i] > headingLevels[i - 1] + 1) { add('accesibilidad', `Salto de encabezados: h${headingLevels[i - 1]} → h${headingLevels[i]} sin nivel intermedio.`); break; }
  }
  if (!/<main\b/i.test(html)) add('accesibilidad', 'Falta la región principal <main>.');
  if (!/<nav\b/i.test(html)) add('accesibilidad', 'Falta la navegación <nav>.');
  if (!/<footer\b/i.test(html)) add('accesibilidad', 'Falta el <footer>.');
  if ((html.match(/<main\b/gi) || []).length > 1) add('accesibilidad', 'Varios <main>: debe haber uno solo (o etiquetados con aria-label).');
  (html.match(/<(div|span)\b[^>]*>/gi) || []).forEach((el) => {
    if (/\son(click|keydown|keyup|mousedown)\s*=/i.test(el) && !/role=["']button["']/i.test(el) && !/tabindex=["']0["']/i.test(el)) add('accesibilidad', `Elemento clicable no accesible por teclado (sin role/tabindex): ${el.slice(0, 60)}`);
  });
  (html.match(/tabindex=["'](\d+)["']/gi) || []).forEach((tb) => {
    if (Number(tb.match(/\d+/)[0]) > 0) add('accesibilidad', `tabindex positivo (${tb}): altera el orden natural de tabulación.`);
  });
  if (/outline:\s*(none|0)\b/i.test(html) && !/:focus-visible/i.test(html)) add('accesibilidad', 'outline:none sin alternativa :focus-visible: el foco de teclado queda invisible.');
  if (!/(href=["']#main|href=["']#contenido|class=["'][^"']*skip)/i.test(html)) add('accesibilidad', 'Sin enlace de salto al contenido principal (skip link).');

  // --- Accesibilidad: alt redundante, formularios huérfanos, ARIA, contraste ---
  imgs.forEach((img) => {
    const alt = (img.match(/\balt=["']([^"']*)["']/i) || [])[1];
    if (alt !== undefined && /^(image|imagen|foto|picture|img)\b/i.test(alt.trim())) add('accesibilidad', `Texto alternativo redundante ("${alt}"): descríbelo o usa alt="" si es decorativo.`);
  });
  const labelFors = new Set([...html.matchAll(/<label[^>]*\bfor=["']([^"']+)["']/gi)].map((m) => m[1]));
  const labelSpans = [...html.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/gi)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  [...html.matchAll(/<(input|select|textarea)\b[^>]*>/gi)].forEach((m) => {
    const field = m[0];
    if (/type=["']hidden["']/i.test(field)) return;
    const id = (field.match(/\bid=["']([^"']+)["']/i) || [])[1];
    const wrapped = labelSpans.some((s) => m.index >= s.start && m.index < s.end);
    const ok = /aria-label(ledby)?=/i.test(field) || (id && labelFors.has(id)) || wrapped;
    if (!ok) add('accesibilidad', `Campo de formulario sin etiqueta asociada: ${field.slice(0, 60)}`);
  });
  const ARIA_OK = new Set(['aria-label','aria-labelledby','aria-describedby','aria-hidden','aria-expanded','aria-controls','aria-current','aria-live','aria-pressed','aria-checked','aria-disabled','aria-required','aria-invalid','aria-haspopup','aria-modal','aria-valuenow','aria-valuemin','aria-valuemax','aria-selected','aria-orientation','aria-activedescendant','aria-owns','aria-flowto','aria-grabbed','aria-dropeffect','aria-relevant','aria-busy','aria-atomic','aria-roledescription','aria-details']);
  (html.match(/\baria-[a-z-]+\s*=/gi) || []).forEach((a) => {
    const name = a.split('=')[0].trim().toLowerCase();
    if (!ARIA_OK.has(name)) add('accesibilidad', `Atributo ARIA no válido: ${name}`);
  });
  (html.match(/style=["'][^"']*color:\s*(#[0-9a-f]{3,6})/gi) || []).forEach((s) => {
    const hex = (s.match(/#([0-9a-f]{3,6})/i) || [])[1] || '';
    let r, g, b;
    if (hex.length === 3) { r = parseInt(hex[0]+hex[0],16); g = parseInt(hex[1]+hex[1],16); b = parseInt(hex[2]+hex[2],16); }
    else if (hex.length === 6) { r = parseInt(hex.slice(0,2),16); g = parseInt(hex.slice(2,4),16); b = parseInt(hex.slice(4,6),16); }
    else return;
    const lum = (0.299*r + 0.587*g + 0.114*b) / 255;
    if (lum > 0.92 && !/background/i.test(s)) add('accesibilidad', `Texto de color muy claro (${s.slice(0, 50)}): posible bajo contraste.`);
  });

  return issues;
}

const categories = ['accesibilidad', 'rendimiento', 'seo', 'buenas-practicas'];
if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
  console.error(`❌ No se encontró la carpeta "${dir}".`);
  console.error('   Pasa la ruta real de tu proyecto web, p. ej.: node scripts/audit.js ./mi-web');
  process.exit(1);
}
const results = walk(dir).map((file) => ({ file, bytes: fs.statSync(file).size, issues: checkPage(fs.readFileSync(file, 'utf8'), /(^|\/)404\.html$/i.test(file)) }));
if (fs.existsSync(path.join(dir, 'llms.txt')) && fs.statSync(path.join(dir, 'llms.txt')).size < 50) {
  results.filter((r) => !/(^|\/)404\.html$/i.test(r.file)).forEach((r) => r.issues.push({ category: 'seo', message: 'llms.txt existe pero está prácticamente vacío: complétalo con tus páginas principales.' }));
}
if (!fs.existsSync(path.join(dir, 'llms.txt'))) {
  results.filter((r) => !/(^|\/)404\.html$/i.test(r.file)).forEach((r) => r.issues.push({ category: 'seo', message: 'Falta llms.txt en la raíz (resumen para agentes IA). Genera con: node scripts/ai-ready.js ' + dir }));
}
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
