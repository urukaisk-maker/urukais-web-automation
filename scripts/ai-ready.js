// Módulo 9: Preparador IA & Velocidad Instantánea (SEO-IA + Speculation Rules) — v2 curada
// Uso: node scripts/ai-ready.js <carpeta> [--inject] [--speculation] [--url=https://tu-web.com]
// Genera: llms.txt (curado, coherente con robots.txt) y structured-data.json (Schema.org por tipo de contenido)
// Con --inject: añade el JSON-LD al <head> de index.html y de cada subpágina según su tipo (idempotente)
// Con --speculation: añade Speculation Rules seguras (prefetch general; prerender solo navegación principal)
const fs = require('fs');
const path = require('path');
const { checkNode } = require('./lib/check-env');
checkNode();

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) || '.';
const doInject = args.includes('--inject');
const doSpeculation = args.includes('--speculation');
const urlArg = args.find((a) => a.startsWith('--url='));
const baseUrl = urlArg ? urlArg.split('=')[1].replace(/\/$/, '') : '';

const esc = (s) => String(s || '').trim();
function readIf(p) { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } }

// Rutas sensibles/utilitarias que nunca se incluyen ni se precargan
const SENSITIVE = /(404|login|logout|sign-?in|sign-?up|register|registro|cart|carrito|checkout|admin|draft|borrador|download|descarga|api)/i;

const indexPath = path.join(dir, 'index.html');
const html = readIf(indexPath);
if (!html) { console.error(`No se encontró index.html en "${dir}".`); process.exit(1); }

const title = esc((html.match(/<title>([^<]+)<\/title>/i) || [])[1]) || 'Sitio web';
const description = esc((html.match(/name=["']description["'][^>]*content=["']([^"']*)["']/i) || [])[1]
  || (html.match(/content=["']([^"']*)["'][^>]*name=["']description["']/i) || [])[1]) || 'Sitio web profesional.';

// robots.txt: rutas prohibidas para rastreo -> se excluyen del llms.txt
const robotsTxt = readIf(path.join(dir, 'robots.txt')) || '';
const disallowPrefixes = [...robotsTxt.matchAll(/^\s*Disallow:\s*(\S+)/gim)].map((m) => m[1]).filter((p) => p && p !== '/');
const blockedByRobots = (href) => disallowPrefixes.some((pre) => href.startsWith(pre));

// Enlaces: internos curados + navegación principal + externos
function extractLinks(fragment) {
  return [...fragment.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((m) => {
    const inner = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const titleAttr = esc((m[0].match(/\btitle=["']([^"']+)["']/i) || [])[1]);
    return { href: m[1].trim(), text: inner || titleAttr || m[1].trim(), desc: titleAttr && titleAttr !== inner ? titleAttr : '' };
  }).filter((l) => l.href && !/^(mailto:|tel:|javascript:|#)/i.test(l.href));
}
const allLinks = extractLinks(html);
const seen = new Set();
const internalLinks = [];
let excludedCount = 0;
for (const l of allLinks) {
  if (/^https?:\/\//i.test(l.href)) continue;
  const clean = l.href.split('#')[0].split('?')[0];
  if (!clean || seen.has(clean)) continue;
  seen.add(clean);
  if (SENSITIVE.test(clean) || blockedByRobots(clean)) { excludedCount++; continue; }
  internalLinks.push({ ...l, href: clean });
}
const externalLinks = allLinks.filter((l) => /^https?:\/\//i.test(l.href)).slice(0, 20);
const navHtml = (html.match(/<nav[^>]*>([\s\S]*?)<\/nav>/i) || [])[1] || '';
const navLinks = [...new Set(extractLinks(navHtml)
  .map((l) => l.href.split('#')[0].split('?')[0])
  .filter((h) => h && !/^https?:\/\//i.test(h) && !SENSITIVE.test(h) && !blockedByRobots(h)))].slice(0, 5);

// Contenidos Markdown (resumen curado)
let mdFiles = [];
try { mdFiles = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.md')); } catch {}
const mdSummaries = mdFiles.filter((f) => f.toLowerCase() !== 'readme.md').map((f) => {
  const raw = readIf(path.join(dir, f)) || '';
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fmTitle = fm && (fm[1].match(/^title:\s*(.+)$/m) || [])[1];
  const fmSummary = fm && (fm[1].match(/^summary:\s*(.+)$/m) || [])[1];
  const h1 = (raw.match(/^# (.+)$/m) || [])[1];
  const label = esc(fmTitle || h1 || f);
  return fmSummary ? `- [${label}](${f}): ${esc(fmSummary)}` : `- ${f}: ${label}`;
});

// 1) llms.txt — estructura estricta y curada
const fmtLink = (l) => `- [${l.text}](${l.href})${l.desc ? `: ${l.desc}` : ''}`;
const llms = `# ${title}

> ${description}
${baseUrl ? `\nURL: ${baseUrl}/` : ''}
## Páginas principales
${internalLinks.length ? internalLinks.slice(0, 30).map(fmtLink).join('\n') : '- (sin páginas internas enlazadas)'}
${externalLinks.length ? `\n## Enlaces externos\n${externalLinks.map(fmtLink).join('\n')}\n` : ''}${mdSummaries.length ? `\n## Contenidos\n${mdSummaries.join('\n')}\n` : ''}
## Sobre esta guía
- Resumen curado generado con Urukais KLick (scripts/ai-ready.js). Solo páginas principales y públicas; excluye utilitarias (404, login, carrito) y rutas bloqueadas en robots.txt.
`;
fs.writeFileSync(path.join(dir, 'llms.txt'), llms);
console.log(`✔ llms.txt generado (${internalLinks.length} páginas principales, ${excludedCount} excluidas por utilitarias/robots)`);

// 2) JSON-LD por tipo de contenido — cero datos inventados
function pageBasics(h) {
  return {
    title: esc((h.match(/<title>([^<]+)<\/title>/i) || [])[1]),
    h1: esc((h.match(/<h1[^>]*>([^<]+)<\/h1>/i) || [])[1]),
  };
}
function articleSchema(h, t, h1, pageUrl) {
  const isArticle = /<article[\s>]/i.test(h) || /property=["']og:type["'][^>]*content=["']article["']/i.test(h);
  if (!isArticle) return null;
  const date = esc((h.match(/article:published_time["'][^>]*content=["']([^"']+)["']/i) || h.match(/content=["']([^"']+)["'][^>]*article:published_time/i) || [])[1]);
  const author = esc((h.match(/name=["']author["'][^>]*content=["']([^"']+)["']/i) || [])[1]);
  return {
    '@type': 'BlogPosting',
    headline: h1 || t,
    ...(date ? { datePublished: date } : {}),
    ...(author ? { author: { '@type': 'Person', name: author } } : {}),
    ...(pageUrl ? { mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl } } : {}),
  };
}
function productSchema(h, t, h1) {
  const priceMatch = h.match(/(\d+(?:[.,]\d{2})?)\s*(€|EUR|\$|USD)/);
  const isProduct = /class=["'][^"']*(producto|product)[^"']*["']/i.test(h) || priceMatch;
  if (!isProduct) return null;
  const product = { '@type': 'Product', name: h1 || t };
  if (priceMatch) {
    const currency = /€|EUR/i.test(priceMatch[2]) ? 'EUR' : 'USD';
    product.offers = { '@type': 'Offer', priceCurrency: currency, price: priceMatch[1].replace(',', '.') };
  }
  return product;
}
const graph = [{
  '@type': 'WebSite',
  name: title,
  description,
  ...(baseUrl ? { url: baseUrl + '/' } : {}),
  inLanguage: 'es',
}];
const homeBasics = pageBasics(html);
const homeArticle = articleSchema(html, homeBasics.title || title, homeBasics.h1, baseUrl ? baseUrl + '/' : '');
if (homeArticle) graph.push(homeArticle);
const homeProduct = productSchema(html, homeBasics.title || title, homeBasics.h1);
if (homeProduct) graph.push(homeProduct);
const email = esc((html.match(/mailto:([^"'<]+)/i) || [])[1]);
if (email) graph.push({ '@type': 'Organization', name: title, email });

// 2b) Subpáginas: schema según su tipo (artículo -> BlogPosting, tienda -> Product)
const pageSchemas = [];
let htmlFiles = [];
try { htmlFiles = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.html')); } catch {}
for (const f of htmlFiles) {
  if (f.toLowerCase() === 'index.html' || SENSITIVE.test(f) || blockedByRobots(f)) continue;
  const ph = readIf(path.join(dir, f));
  if (!ph) continue;
  const pb = pageBasics(ph);
  const purl = baseUrl ? `${baseUrl}/${f}` : '';
  const list = [articleSchema(ph, pb.title, pb.h1, purl), productSchema(ph, pb.title, pb.h1)].filter(Boolean);
  if (!list.length) continue;
  if (purl) for (const sc of list) if (sc['@type'] === 'Product') sc.url = purl;
  graph.push(...list);
  pageSchemas.push({ file: f, list });
}
const schema = graph.length === 1
  ? { '@context': 'https://schema.org', ...graph[0] }
  : { '@context': 'https://schema.org', '@graph': graph };
fs.writeFileSync(path.join(dir, 'structured-data.json'), JSON.stringify(schema, null, 2));
console.log(`✔ structured-data.json (${graph.map((g) => g['@type']).join(' + ')})`);

// 3) Inyección opcional (idempotente)
let out = html;
if (doInject && !/application\/ld\+json/i.test(out)) {
  const tag = `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>`;
  out = out.includes('</head>') ? out.replace('</head>', `${tag}\n</head>`) : out + tag;
  console.log('✔ JSON-LD inyectado en index.html');
} else if (doInject) console.log('ℹ️  JSON-LD ya presente (sin cambios)');

if (doInject) {
  for (const { file, list } of pageSchemas) {
    const fp = path.join(dir, file);
    const ph = readIf(fp);
    if (!ph || /application\/ld\+json/i.test(ph)) { console.log(`ℹ️  JSON-LD ya presente en ${file} (sin cambios)`); continue; }
    const pageSchema = list.length === 1
      ? { '@context': 'https://schema.org', ...list[0] }
      : { '@context': 'https://schema.org', '@graph': list };
    const tag = `<script type="application/ld+json">\n${JSON.stringify(pageSchema, null, 2)}\n</script>`;
    fs.writeFileSync(fp, ph.includes('</head>') ? ph.replace('</head>', `${tag}\n</head>`) : ph + tag);
    console.log(`✔ JSON-LD en ${file} (${list.map((sc) => sc['@type']).join(' + ')})`);
  }
}

if (doSpeculation && !/speculationrules/i.test(out)) {
  const not = ['/api/*', '/*logout*', '/*login*', '/*cart*', '/*checkout*', '/*download*', '/*admin*']
    .map((p) => ({ href_matches: p }));
  const rules = {
    prefetch: [{ source: 'document', where: { and: [{ href_matches: '/*' }, { not }] } }],
  };
  if (navLinks.length) {
    rules.prerender = navLinks.map((h) => ({
      source: 'document',
      where: { and: [{ href_matches: h.startsWith('/') ? h : `/${h}` }, { not }] },
    }));
  }
  const tag = `<script type="speculationrules">\n${JSON.stringify(rules, null, 2)}\n</script>`;
  out = out.includes('</head>') ? out.replace('</head>', `${tag}\n</head>`) : out + tag;
  console.log(`✔ Speculation Rules inyectadas (prefetch + prerender de ${navLinks.length} ruta(s) de navegación${navLinks.length ? '' : '; sin nav detectable: solo prefetch'})`);
} else if (doSpeculation) console.log('ℹ️  Speculation Rules ya presentes (sin cambios)');

if (out !== html) fs.writeFileSync(indexPath, out);
console.log('✔ Módulo 9 completado: web lista para agentes IA y navegación instantánea.');
