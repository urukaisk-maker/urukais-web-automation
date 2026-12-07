/* ⚡ Urukais KLick — app completa (11 módulos) · 100% en el navegador */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2600); }
function download(name, content, type='text/plain'){
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content],{type:type+';charset=utf-8'}));
  const a=document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function copyText(t){ try{ await navigator.clipboard.writeText(t); toast('📋 Copiado al portapapeles'); }catch{ toast('⚠️ No se pudo copiar automáticamente'); } }
document.addEventListener('click', e=>{ const b=e.target.closest('[data-copy]'); if(b) copyText(b.dataset.copy); });

/* ---------- Navegación por pestañas ---------- */
const BOT_MSGS={
  inicio:'«¡Hola, creador! Elige un módulo arriba y empecemos a construir el futuro. ⚡»',
  scaffold:'«Siguiente paso tras crear: audita tu proyecto en el módulo 2. 🔍»',
  audit:'«¿Ves un aviso de CLS? Pon width/height a tus imágenes. ¿LCP bajo? Hero en AVIF sin lazy. 🎯»',
  images:'«Recuerda: AVIF primero, WebP de respaldo, y lazy solo bajo el fold. 🖼️»',
  pipeline:'«Con la auditoría en verde, fusiona la PR y activa Pages: Settings → Pages → GitHub Actions. 🚀»',
  component:'«Pega el componente y luego audita la página completa en el módulo 2. 🧩»',
  content:'«El índice se genera solo con front matter (title, date, tags). ✍️»',
  monitor:'«El uptime real 24/7 lo da el cron de GitHub Actions (módulo 4), no esta pestaña. 📡»',
  report:'«Cruza la auditoría con el uptime del monitor: eso es lo que el cliente entiende. 📊»',
  ai:'«Con llms.txt + JSON-LD los agentes IA te indexan sin alucinaciones. Y con Speculation Rules, navegar es instantáneo. 🤖»',
  links:'«Un enlace roto es un cliente perdido: comprueba antes de publicar. 🔗»',
  seo:'«Sitemap para Google, llms.txt para la IA: que te encuentren en todas partes. 🗺️»',
  bundle:'«Cadena completa y a publicar: auditoría, enlaces, IA y SEO en verde antes del ZIP. 📦»',
  diff:'«Compara hoy con hace dos semanas: lo resuelto se celebra y lo nuevo se caza al vuelo. 📊»',
};
function go(tab){
  closeMobileMenu();
  $$('.tabs button').forEach(b=>b.classList.toggle('active', b.dataset.tab===tab));
  $$('.panel').forEach(p=>p.classList.toggle('active', p.id==='panel-'+tab));
  window.scrollTo({top:0,behavior:'smooth'});
  const bm=$('#bot-msg'); if(bm&&BOT_MSGS[tab]) bm.textContent=BOT_MSGS[tab];
}
$('#tabs').addEventListener('click', e=>{ const b=e.target.closest('[data-tab]'); if(b) go(b.dataset.tab); });
/* 📱 Menú móvil desplegable */
const menuBtn=$('#menu-btn'), tabsNav=$('#tabs');
function closeMobileMenu(){
  if(!tabsNav) return;
  tabsNav.classList.remove('open');
  if(menuBtn){ menuBtn.setAttribute('aria-expanded','false'); menuBtn.setAttribute('aria-label','Abrir menú de módulos'); menuBtn.textContent='☰'; }
}
menuBtn?.addEventListener('click', ()=>{
  const open=tabsNav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open?'Cerrar menú de módulos':'Abrir menú de módulos');
  menuBtn.textContent=open?'✖':'☰';
});
document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeMobileMenu(); });
window.matchMedia?.('(min-width: 861px)')?.addEventListener?.('change', e=>{ if(e.matches) closeMobileMenu(); });
document.addEventListener('click', e=>{ const b=e.target.closest('[data-goto]'); if(b) go(b.dataset.goto); });

/* ---------- Bot KLICK ---------- */
const botPhrases=[
  '«¡Hola, creador! Elige un módulo arriba y empecemos a construir el futuro. ⚡»',
  '«Consejo: audita tu web antes de desplegarla. El módulo 2 tarda 1 segundo. 🔍»',
  '«Las imágenes WebP pesan hasta 70% menos. Prueba el módulo 3. 🖼️»',
  '«Un pipeline que despliega solo es como un robot que cocina: tú diriges, él trabaja. 🚀»',
  '«Todo esto funciona sin servidor. Tu navegador ES la nave. 🛰️»'];
let botI=0;
$('#bot-btn').addEventListener('click', ()=>{ botI=(botI+1)%botPhrases.length; $('#bot-msg').textContent=botPhrases[botI]; });

/* ---------- ZIP mínimo (método STORE, sin compresión) ---------- */
const CRC_TABLE=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(bytes){let c=0xFFFFFFFF;for(const b of bytes)c=CRC_TABLE[(c^b)&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function makeZip(files){ // files: [{name, content(string)}]
  const enc=new TextEncoder(); const chunks=[]; const central=[]; let offset=0;
  for(const f of files){
    const nameB=enc.encode(f.name), data=(f.content instanceof Uint8Array)?f.content:enc.encode(f.content), crc=crc32(data);
    const local=new DataView(new ArrayBuffer(30));
    local.setUint32(0,0x04034b50,true); local.setUint16(4,20,true); local.setUint16(6,0,true);
    local.setUint16(8,0,true); local.setUint16(10,0,true); local.setUint16(12,0,true);
    local.setUint32(14,crc,true); local.setUint32(18,data.length,true); local.setUint32(22,data.length,true);
    local.setUint16(26,nameB.length,true); local.setUint16(28,0,true);
    chunks.push(new Uint8Array(local.buffer),nameB,data);
    const cen=new DataView(new ArrayBuffer(46));
    cen.setUint32(0,0x02014b50,true); cen.setUint16(4,20,true); cen.setUint16(6,20,true);
    cen.setUint32(10,0,true); cen.setUint32(12,0,true); cen.setUint32(14,0,true); cen.setUint32(16,crc,true);
    cen.setUint32(20,data.length,true); cen.setUint32(24,data.length,true);
    cen.setUint16(28,nameB.length,true); cen.setUint32(42,offset,true);
    central.push(new Uint8Array(cen.buffer),nameB);
    offset+=30+nameB.length+data.length;
  }
  const cenSize=central.reduce((a,c)=>a+c.length,0);
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true); end.setUint16(8,files.length,true); end.setUint16(10,files.length,true);
  end.setUint32(12,cenSize,true); end.setUint32(16,offset,true);
  return new Blob([...chunks,...central,new Uint8Array(end.buffer)],{type:'application/zip'});
}
async function zipBlobs(files){ // [{name, blob}] -> Blob zip
  const out=[];
  for(const f of files) out.push({name:f.name, content:new Uint8Array(await f.blob.arrayBuffer())});
  return makeZip(out);
}

/* ---------- 1 · SCAFFOLD ---------- */
const SCAFFOLD_SECTIONS={
  landing:'<section class="hero"><h1>{{title}}</h1><p>La solución del futuro, hoy.</p><a class="btn" href="#contacto">Empezar</a></section><section id="contacto"><h2>Contacto</h2><p>hola@{{name}}.com</p></section>',
  portafolio:'<section class="hero"><h1>{{title}}</h1><p>Portafolio de proyectos</p></section><section class="grid"><article>Proyecto Alpha</article><article>Proyecto Beta</article><article>Proyecto Gamma</article></section>',
  tienda:'<section class="hero"><h1>{{title}}</h1><p>Tienda del futuro</p></section><section class="grid"><article class="producto">🚀 Cohete KLick — 99 €</article><article class="producto">🤖 Robot asistente — 149 €</article><article class="producto">🛸 Dron explorador — 79 €</article></section>',
  blog:'<section class="hero"><h1>{{title}}</h1><p>Historias desde el futuro</p></section><article><h2>Primer post</h2><p>Bienvenido al blog.</p></article>'
};
let scaffoldFiles=[];
function scaffoldHTML(type,name,title,color){
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — ${esc(name)}</title>
<meta name="description" content="Proyecto ${type} generado con Urukais KLick">
<link rel="stylesheet" href="css/styles.css">
</head>
<body>
<header><strong>⚡ ${esc(title)}</strong><nav><a href="#">Inicio</a> <a href="#">Proyectos</a> <a href="#">Contacto</a></nav></header>
<main>
${SCAFFOLD_SECTIONS[type].replaceAll('{{title}}',esc(title)).replaceAll('{{name}}',esc(name))}
</main>
<footer>© 2026 ${esc(title)} · Hecho con Urukais KLick</footer>
<script src="js/app.js" defer><\/script>
</body>
</html>`;
}
function scaffoldCSS(color){
  return `:root{--accent:${color};--bg:#07051a;--text:#e8e6ff}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:var(--bg);color:var(--text)}
header{display:flex;justify-content:space-between;padding:1rem 1.5rem;border-bottom:1px solid var(--accent)}
nav a{color:var(--accent);margin-left:1rem;text-decoration:none}
main{max-width:960px;margin:0 auto;padding:2rem 1rem}
.hero{text-align:center;padding:3rem 0}.hero h1{font-size:2.6rem;background:linear-gradient(90deg,var(--accent),#f472b6);-webkit-background-clip:text;color:transparent}
.btn{background:var(--accent);color:#06121f;padding:.7rem 1.4rem;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1rem}
.grid article,.producto{background:#141034;border:1px solid var(--accent);border-radius:14px;padding:1.2rem}
footer{text-align:center;padding:2rem;color:#a5a0d8}`;
}
function generateScaffold(){
  const type=$('#sc-type').value, name=($('#sc-name').value.trim()||'mi-proyecto').replace(/\s+/g,'-');
  const title=$('#sc-title').value.trim()||name, color=$('#sc-color').value;
  scaffoldFiles=[
    {name:`${name}/index.html`, content:scaffoldHTML(type,name,title,color)},
    {name:`${name}/css/styles.css`, content:scaffoldCSS(color)},
    {name:`${name}/js/app.js`, content:`// ⚡ ${title} — generado por Urukais KLick\nconsole.log('🚀 ${name} listo');\n`},
    {name:`${name}/README.md`, content:`# ${title}\n\nProyecto **${type}** generado con Urukais KLick.\n\n## Uso\n\nAbre \`index.html\` en el navegador o sirve la carpeta:\n\n\`\`\`bash\nnpx serve ${name}\n\`\`\`\n`},
    {name:`${name}/.gitignore`, content:'node_modules/\ndist/\n.env.local\n'},
    {name:`${name}/package.json`, content:JSON.stringify({name,version:'0.1.0',private:true,scripts:{start:'npx --yes serve . -l 3000'}},null,2)},
    {name:`${name}/.github/workflows/deploy.yml`, content:'name: Calidad y despliegue\non:\n  push:\n    branches: [main]\npermissions:\n  contents: read\n  pages: write\n  id-token: write\nconcurrency:\n  group: pages\n  cancel-in-progress: false\njobs:\n  publicar:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/upload-pages-artifact@v3\n        with: { path: \'.\' }\n      - uses: actions/deploy-pages@v4\n'},
    {name:`${name}/404.html`, content:'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>404</title></head><body style="font-family:system-ui;text-align:center;padding:4rem"><h1>🛸 404 — perdido en el espacio</h1><a href="index.html">Volver al inicio</a></body></html>'},
  ];
  $('#sc-cmd').textContent=`node scripts/scaffold.js ${type} ${name}`;
  $('#sc-tree').textContent=scaffoldFiles.map(f=>'📄 '+f.name).join('\n');
  $('#sc-preview').textContent=scaffoldFiles[0].content;
  $('#sc-download').disabled=false;
  toast('🏗️ Proyecto generado: '+name);
}
$('#scaffold-form').addEventListener('submit', e=>{e.preventDefault();generateScaffold();});
$('#sc-type').addEventListener('change', ()=>{ if(scaffoldFiles.length) generateScaffold(); });
$('#sc-download').addEventListener('click', ()=>{
  const name=scaffoldFiles[0].name.split('/')[0];
  download(name+'.zip', makeZip(scaffoldFiles));
  toast('⬇️ ZIP descargado — descomprímelo y ábrelo 🎉');
});

/* ---------- 2 · AUDITOR ---------- */
const DEMO_HTML=`<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><title>Mi web del futuro</title>
<meta name="description" content="Una web increíble creada con Urukais KLick">
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><header><h1>Hola futuro</h1></header>
<main><p>Texto de ejemplo con un <a href="https://urukaisk-maker.github.io">enlace real</a> y otro <a href="#">enlace vacío</a>.</p>
<img src="robot.jpg" alt="Robot asistente anime del futuro">
<button aria-label="Lanzar nave">🚀 Lanzar</button></main></body></html>`;
let lastAudit=null;
function runAudit(html){
  const doc=new DOMParser().parseFromString(html,'text/html');
  const checks=[];
  const add=(ok,level,label,detail,cat='general')=>checks.push({ok,level,label,detail,cat});
  const has=(sel)=>!!doc.querySelector(sel);
  add(has('title')&&doc.title.trim().length>=10,'ok','Título de página', doc.title?`"${doc.title}" (${doc.title.length} caracteres)`:'Falta <title>');
  const desc=doc.querySelector('meta[name="description"]');
  add(!!desc&&desc.content.length>=50,'ok','Meta description', desc?`${desc.content.length} caracteres (ideal: 50–160)`:'Falta la meta description');
  add(!!doc.documentElement.getAttribute('lang'),'ok','Idioma declarado (lang)', doc.documentElement.getAttribute('lang')||'Falta atributo lang en <html>');
  add(has('meta[name="viewport"]'),'ok','Viewport responsive','' );
  add(!!doc.querySelector('meta[charset]'),'ok','Charset declarado','');
  const imgs=[...doc.images]; const imgsSinAlt=imgs.filter(i=>!i.hasAttribute('alt'));
  add(imgsSinAlt.length===0,'ok',`Imágenes con texto alternativo (${imgs.length})`, imgsSinAlt.length?`${imgsSinAlt.length} sin alt — malo para accesibilidad y SEO`:'Todas tienen alt');
  const h1s=doc.querySelectorAll('h1');
  add(h1s.length===1,'ok',`Un único <h1> (${h1s.length})`, h1s.length!==1?'Debe haber exactamente un h1 por página':'Perfecto');
  const links=[...doc.links]; const vacios=links.filter(a=>!a.getAttribute('href')||a.getAttribute('href')==='#');
  add(vacios.length===0,'ok',`Enlaces útiles (${links.length})`, vacios.length?`${vacios.length} enlace(s) con href="#"`:'Sin enlaces vacíos');
  const btns=[...doc.querySelectorAll('button')]; const btnsSin=btns.filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label'));
  add(btnsSin.length===0,'ok',`Botones accesibles (${btns.length})`, btnsSin.length?'Botones sin texto ni aria-label':'Todos tienen nombre accesible');
  add(has('header')&&has('main')&&has('footer'),'ok','Estructura semántica (header/main/footer)','');
  const inputs=[...doc.querySelectorAll('input,select,textarea')]; const sinLabel=inputs.filter(i=>!(i.id&&doc.querySelector(`label[for="${i.id}"]`))&&!i.getAttribute('aria-label'));
  add(sinLabel.length===0,'ok',`Formularios con etiquetas (${inputs.length})`, sinLabel.length?`${sinLabel.length} campo(s) sin label`:'Campos etiquetados');
  const scripts=doc.querySelectorAll('script').length;
  add(scripts<=5,'ok',`Scripts moderados (${scripts})`, scripts>5?'Muchos scripts pueden ralentizar la carga':'');
  add(html.length<300000,'ok',`Peso del HTML (${(html.length/1024).toFixed(1)} KB)`,'');
  add(has('link[rel="icon"]'),'ok','Favicon configurado','','buenas-practicas');
  // --- Alineado con audit.js (CLI): CWV + accesibilidad clave ---
  const sinDimsM=imgs.filter(i=>!i.hasAttribute('width')||!i.hasAttribute('height'));
  add(sinDimsM.length===0,'ok',`Imágenes con width/height (${imgs.length-sinDims.length}/${imgs.length})`, sinDimsM.length?'Sin dimensiones = riesgo CLS':'Protege el CLS','rendimiento');
  const heroImg=doc.querySelector('img[fetchpriority="high"]')||imgs[0];
  add(!heroImg||(heroImg.loading!=='lazy'&&heroImg.getAttribute('fetchpriority')!=='low'),'ok','Hero sin lazy ni prioridad baja', heroImg&&heroImg.loading==='lazy'?'El hero no debe llevar loading="lazy" (LCP)':'Hero cargando eager','rendimiento');
  const modernasM=imgs.filter(i=>/\.(avif|webp)(\?|#|$)/i.test(i.getAttribute('src')||''));
  add(imgs.length===0||modernasM.length>0,'ok',`Formatos AVIF/WebP (${modernasM.length}/${imgs.length})`,'AVIF principal + WebP respaldo (2026)','rendimiento');
  const lv=[...doc.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h=>+h.tagName[1]); let salto=false;
  for(let i=1;i<lv.length;i++) if(lv[i]>lv[i-1]+1) salto=true;
  add(!salto,'ok','Jerarquía de encabezados sin saltos', salto?'Hay saltos de nivel (h1→h3…)':'Orden correcto','accesibilidad');
  const clicables=[...doc.querySelectorAll('div[onclick],span[onclick]')].filter(e=>e.getAttribute('role')!=='button'&&e.getAttribute('tabindex')!=='0');
  add(clicables.length===0,'ok',`Clicables accesibles por teclado (${clicables.length})`,'Usa <button> o role="button" tabindex="0"','accesibilidad');
  const tabPos=[...doc.querySelectorAll('[tabindex]')].filter(e=>+e.getAttribute('tabindex')>0);
  add(tabPos.length===0,'ok','Sin tabindex positivos', tabPos.length?'Alteran el orden de tabulación':'','accesibilidad');
  const altRed=imgs.filter(i=>/^(image|imagen|foto|picture|img)\b/i.test((i.getAttribute('alt')||'').trim()));
  add(altRed.length===0,'ok','Textos alternativos no redundantes', altRed.length?`Redundantes: ${altRed.length}`:'','accesibilidad');
  const mediaSin=[...doc.querySelectorAll('video,iframe')].filter(e=>!e.hasAttribute('width')||!e.hasAttribute('height'));
  add(mediaSin.length===0,'ok',`Vídeo/iframe con dimensiones (${mediaSin.length})`,'Sin width/height hay riesgo CLS','rendimiento');
  add(!/outline:\s*(none|0)\b/i.test(html)||/:focus-visible/i.test(html),'ok','Foco visible (outline)','outline:none sin :focus-visible deja el foco invisible','accesibilidad');
  // --- Nuevos checks 2026: Core Web Vitals y buenas prácticas ---
  const sinDims=imgs.filter(i=>!i.hasAttribute('width')||!i.hasAttribute('height'));
  add(sinDims.length===0,'ok',`Imágenes con width/height (${imgs.length-sinDims.length}/${imgs.length})`, sinDims.length?'Sin dimensiones = saltos de layout (CLS ≤ 0,1 en riesgo)':'Protege el CLS','rendimiento');
  const modernas=imgs.filter(i=>/\.(avif|webp)(\?|#|$)/i.test(i.getAttribute('src')||''));
  add(imgs.length===0||modernas.length>0,'ok',`Formatos modernos AVIF/WebP (${modernas.length}/${imgs.length})`, modernasM.length?'AVIF principal + WebP respaldo (2026)':'Convierte a AVIF/WebP: 30-50% menos peso','rendimiento');
  const lazyImgs=imgs.filter(i=>i.loading==='lazy');
  add(imgs.length===0||lazyImgs.length>0,'ok',`Lazy loading bajo el fold (${lazyImgs.length})`, lazyImgs.length?'El hero NO debe llevar lazy (daña el LCP)':'Aplica loading="lazy" bajo el fold, nunca en el hero','rendimiento');
  add(has('link[rel="canonical"]'),'ok','Canonical','Falta rel="canonical"','seo');
  add(!!doc.querySelector('meta[property="og:title"]'),'ok','Open Graph (og:title)','Falta og:title para compartir en redes','seo');
  const blankSin=links.filter(a=>a.target==='_blank'&&!/(^|\s)noopener(\s|$)/.test(a.rel||''));
  add(blankSin.length===0,'ok',`target="_blank" seguro (${blankSin.length})`,'Añade rel="noopener"','buenas-practicas');
  const ids=[...doc.querySelectorAll('[id]')].map(e=>e.id); const dupIds=ids.filter((x,i)=>ids.indexOf(x)!==i);
  add(dupIds.length===0,'ok','IDs únicos', dupIds.length?`Duplicados: ${[...new Set(dupIds)].join(', ')}`:'Sin duplicados','buenas-practicas');
  add(has('meta[name="theme-color"]'),'ok','theme-color','','buenas-practicas');
  add(!!doc.querySelector('script[type="application/ld+json"]'),'ok','Datos estructurados JSON-LD','Sin Schema.org: menos visible para agentes IA (usa el módulo 9)','seo');
  add(!!doc.querySelector('script[type="speculationrules"]'),'ok','Speculation Rules (navegación instantánea)','Sin reglas de precarga/prerender (módulo 9)','rendimiento');
  add(!!doc.querySelector('link[rel="llms"],a[href$="llms.txt"]')||html.includes('llms.txt'),'ok','llms.txt para agentes IA','Genera llms.txt con el módulo 9','seo');
  const bloqueantes=[...doc.querySelectorAll('head script')].filter(s=>!s.defer&&!s.async&&s.type!=='module'&&!s.type);
  add(bloqueantes.length===0,'ok',`Scripts no bloqueantes en <head> (${bloqueantes.length})`, bloqueantes.length?'Usa defer/async: bloquean el LCP':'','rendimiento');
  const cats={};
  for(const c of checks){ cats[c.cat]=cats[c.cat]||{ok:0,total:0}; cats[c.cat].total++; if(c.ok)cats[c.cat].ok++; }
  const score=Math.round(checks.reduce((a,c)=>a+(c.level==='ok'?(c.ok?1:0.45):0),0)/checks.length*100);
  return {date:new Date().toISOString(), score, checks, categories:cats, bytes:html.length};
}
function renderAudit(r){
  lastAudit=r;
  const color=r.score>=80?'var(--lime)':r.score>=50?'var(--amber)':'var(--red)';
  $('#audit-result').classList.remove('hidden');
  $('#audit-result').innerHTML=`
    <div class="row"><span class="score-big" style="color:${color}">${r.score}<small style="font-size:1rem;color:var(--muted)">/100</small></span>
    <div><b>${r.score>=80?'🟢 Web sana':r.score>=50?'🟠 A mejorar':'🔴 Necesita atención'}</b><br><span class="hint">${r.checks.filter(c=>c.ok).length}/${r.checks.length} comprobaciones superadas · ${(r.bytes/1024).toFixed(1)} KB analizados</span></div></div>
    <div class="bar"><i style="width:${r.score}%"></i></div>
    ${Object.entries(r.categories||{}).map(([n,c])=>`<p class="hint" style="margin:.2rem 0">${esc(n)}: <b>${Math.round(c.ok/c.total*100)}%</b> (${c.ok}/${c.total})</p><div class="bar" style="height:8px"><i style="width:${Math.round(c.ok/c.total*100)}%"></i></div>`).join('')}
    ${r.checks.map(c=>`<div class="check"><span class="ico">${c.ok?'✅':'⚠️'}</span><div><b>${esc(c.label)}</b>${c.detail?`<small>${esc(c.detail)}</small>`:''}</div></div>`).join('')}`;
  $('#audit-json').disabled=false; $('#audit-html').disabled=false;
  toast(`🔍 Auditoría lista: ${r.score}/100`);
}
$('#audit-run').addEventListener('click', ()=>{
  const html=$('#audit-input').value.trim();
  if(!html){ toast('⚠️ Pega un HTML o carga el ejemplo'); return; }
  renderAudit(runAudit(html));
});
$('#audit-demo').addEventListener('click', ()=>{ $('#audit-input').value=DEMO_HTML; toast('▶ Ejemplo cargado'); });
$('#audit-deep')?.addEventListener('click', ()=>{
  const u=$('#audit-url').value.trim();
  if(!u){ toast('⚠️ Escribe la URL pública de tu web'); return; }
  window.open('https://pagespeed.web.dev/analysis?url='+encodeURIComponent(u),'_blank','noopener');
});
$('#audit-clear').addEventListener('click', ()=>{ $('#audit-input').value=''; $('#audit-result').classList.add('hidden'); });
$('#audit-file').addEventListener('change', async e=>{
  const f=e.target.files[0]; if(!f) return;
  $('#audit-input').value=await f.text(); toast('📂 Archivo cargado: '+f.name);
});
$('#audit-json').addEventListener('click', ()=>download('informe-auditoria.json', JSON.stringify(lastAudit,null,2),'application/json'));
$('#audit-html').addEventListener('click', ()=>{
  const rows=lastAudit.checks.map(c=>`<tr><td>${c.ok?'✅':'⚠️'}</td><td>${esc(c.label)}</td><td>${esc(c.detail||'—')}</td></tr>`).join('');
  download('informe-auditoria.html',`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe de auditoría</title><style>body{font-family:system-ui;max-width:800px;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:.5rem}.score{font-size:3rem;font-weight:900}</style></head><body><h1>🔍 Informe de auditoría — Urukais KLick</h1><p class="score">${lastAudit.score}/100</p><p>${new Date(lastAudit.date).toLocaleString('es-ES')}</p><table><tr><th></th><th>Comprobación</th><th>Detalle</th></tr>${rows}</table><p><i>Comprobaciones heurísticas básicas. No sustituye a Lighthouse ni a una auditoría completa de accesibilidad.</i></p></body></html>`,'text/html');
});

/* ---------- 3 · OPTIMIZADOR DE IMÁGENES (Canvas) ---------- */
let optimizedImgs=[];
function fmtBytes(n){ return n<1024? n+' B' : n<1048576? (n/1024).toFixed(1)+' KB' : (n/1048576).toFixed(2)+' MB'; }
async function processImage(file){
  const maxW=+$('#img-width').value, q=+$('#img-quality').value/100, fmt=$('#img-format').value;
  const bmp=await createImageBitmap(file);
  const scale=Math.min(1, maxW/bmp.width);
  const w=Math.max(1,Math.round(bmp.width*scale)), h=Math.max(1,Math.round(bmp.height*scale));
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  canvas.getContext('2d').drawImage(bmp,0,0,w,h);
  const blob=await new Promise(r=>canvas.toBlob(r,fmt,q));
  const ext=fmt.includes('webp')?'webp':fmt.includes('png')?'png':'jpg';
  return {name:file.name.replace(/\.[^.]+$/,'')+'-optimizada.'+ext, blob, origSize:file.size, newSize:blob.size, w,h, url:URL.createObjectURL(blob)};
}
async function handleImages(files){
  for(const f of files){
    if(!f.type.startsWith('image/')) continue;
    try{ optimizedImgs.push(await processImage(f)); }catch{ toast('⚠️ No se pudo procesar: '+f.name); }
  }
  renderImages(); toast('🖼️ Imágenes optimizadas');
}
function renderImages(){
  const box=$('#img-list');
  if(!optimizedImgs.length){ box.innerHTML='<p class="hint">Sin imágenes todavía. 🖼️</p>'; return; }
  const totIn=optimizedImgs.reduce((a,x)=>a+x.origSize,0), totOut=optimizedImgs.reduce((a,x)=>a+x.newSize,0);
  box.innerHTML=optimizedImgs.map((im,i)=>{
    const saving=Math.max(0,Math.round((1-im.newSize/im.origSize)*100));
    return `<div class="img-item"><img src="${im.url}" alt="Optimizada">
      <b>${esc(im.name)}</b><br><span class="sizes">${im.w}×${im.h} · ${fmtBytes(im.origSize)} → ${fmtBytes(im.newSize)} (−${saving}%)</span><br>
      <button class="btn small primary" data-dl-img="${i}">⬇️ Descargar</button></div>`;
  }).join('')+`<p class="hint" style="grid-column:1/-1">📊 Total: ${fmtBytes(totIn)} → <b>${fmtBytes(totOut)}</b> (−${totIn?Math.round((1-totOut/totIn)*100):0}%) en ${optimizedImgs.length} imagen(es)</p>`;
}
$('#img-input').addEventListener('change', e=>handleImages([...e.target.files]));
$('#img-width').addEventListener('input', e=>$('#img-w-val').textContent=e.target.value);
$('#img-quality').addEventListener('input', e=>$('#img-q-val').textContent=e.target.value+'%');
$('#img-download-all').addEventListener('click', async ()=>{
  if(!optimizedImgs.length) return;
  download('imagenes-optimizadas.zip', await zipBlobs(optimizedImgs.map(im=>({name:im.name,blob:im.blob}))));
  toast('⬇️ ZIP de imágenes descargado');
});
$('#img-list').addEventListener('click', e=>{
  const b=e.target.closest('[data-dl-img]'); if(!b) return;
  const im=optimizedImgs[+b.dataset.dlImg]; download(im.name, im.blob);
});

/* ---------- 4 · PIPELINE ---------- */
let pipeYAML=''; let pipeCronYAML=''; let pipeSteps=[];
function generatePipeline(){
  const repo=$('#pipe-repo').value.trim()||'mi-web', branch=$('#pipe-branch').value.trim()||'main', dir=$('#pipe-dir').value.trim()||'.';
  const nodeV=$('#pipe-node')?.value||'20';
  const doAudit=$('#pipe-audit')?.checked!==false, doOpt=$('#pipe-opt')?.checked!==false, doCron=$('#pipe-cron')?.checked===true;
  pipeSteps=['📥 Checkout del código',`🟢 Instalar Node.js ${nodeV}`,'📦 npm ci / install'];
  if(doAudit) pipeSteps.push('🔍 Auditoría Urukais KLick (presupuesto CWV)');
  if(doOpt) pipeSteps.push('🖼️ Optimizar imágenes AVIF/WebP (sharp)');
  pipeSteps.push('🧪 Tests','🚀 Desplegar en GitHub Pages');
  if(doCron) pipeSteps.push('📡 Monitor programado cada hora (cron)');
  pipeYAML=`name: Deploy ${repo} a GitHub Pages
on:
  push:
    branches: [${branch}]
  pull_request:
    branches: [${branch}]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '${nodeV}' }
      - run: npm install${doAudit?`
      - run: node scripts/audit.js ${dir} --out informe`:''}${doOpt?`
      - run: node scripts/optimize-images.js assets/img dist/img`:''}
      - run: npm test --if-present
      - uses: actions/upload-pages-artifact@v3
        with: { path: '${dir}' }
      - uses: actions/deploy-pages@v4`;
  pipeCronYAML=doCron?`name: Monitor 24/7 (${repo})
on:
  schedule: [{ cron: '0 * * * *' }]
  workflow_dispatch:
jobs:
  monitor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '${nodeV}' }
      - run: node scripts/monitor.js sites/sites.json
        env:
          SLACK_WEBHOOK_URL: \${{ secrets.SLACK_WEBHOOK_URL }}`:'';
  $('#pipe-steps').innerHTML=pipeSteps.map(s=>`<li>${esc(s)}</li>`).join('');
  $('#pipe-yaml').textContent=pipeYAML+(pipeCronYAML?`\n\n# ===== monitor.yml (segundo archivo) =====\n`+pipeCronYAML:'');
  $('#pipe-sim').disabled=false; $('#pipe-download').disabled=false;
}
$('#pipe-form').addEventListener('submit', e=>{e.preventDefault();generatePipeline();toast('🚀 Pipeline generado');});
$('#pipe-download').addEventListener('click', async ()=>{
  if(pipeCronYAML){
    download('pipeline.zip', makeZip([
      {name:'.github/workflows/deploy.yml',content:pipeYAML},
      {name:'.github/workflows/monitor.yml',content:pipeCronYAML},
    ]));
  } else download('deploy.yml',pipeYAML);
});
$('#pipe-sim').addEventListener('click', async ()=>{
  const lis=$$('#pipe-steps li'); lis.forEach(l=>l.className='');
  for(const li of lis){
    li.classList.add('running'); await new Promise(r=>setTimeout(r,650));
    li.classList.remove('running'); li.classList.add('done'); li.textContent=li.textContent+' ✅';
  }
  toast('🎉 Despliegue simulado completado');
});

/* ---------- 5 · COMPONENTES ---------- */
const compFiles={html:'',css:'',js:''}; let compName='TarjetaProducto';
function buildComponent(){
  const name=$('#comp-name').value.trim(), type=$('#comp-type').value;
  const title=$('#comp-title').value.trim()||name, text=$('#comp-text').value.trim();
  compName=/^[A-Z][A-Za-z0-9]*$/.test(name)?name:'MiComponente';
  const cls=compName.replace(/([a-z])([A-Z])/g,'$1-$2').toLowerCase();
  const bodies={
    tarjeta:`<article class="${cls}"><h3>{{t}}</h3><p>{{x}}</p><button>Ver más</button></article>`,
    boton:`<button class="${cls}">{{t}}</button>`,
    hero:`<section class="${cls}"><h2>{{t}}</h2><p>{{x}}</p><a href="#">Empezar 🚀</a></section>`,
    formulario:`<form class="${cls}" onsubmit="return false"><h3>{{t}}</h3><input placeholder="Tu nombre" aria-label="Nombre"><input type="email" placeholder="tu@email.com" aria-label="Email"><button>Enviar</button></form>`,
    navbar:`<nav class="${cls}"><strong>⚡ {{t}}</strong><span><a href="#">Inicio</a> <a href="#">Proyectos</a> <a href="#">Contacto</a></span></nav>`,
    faq:`<div class="${cls}"><h3>{{t}}</h3><details><summary>{{x}}</summary><p>Respuesta de ejemplo. Edita este texto con tu información.</p></details><details><summary>¿Cómo se usa?</summary><p>Pega el HTML, el CSS y el JS en tu proyecto. Sin dependencias.</p></details></div>`,
    modal:`<div class="${cls}-overlay"><div class="${cls}" role="dialog" aria-modal="true"><h3>{{t}}</h3><p>{{x}}</p><button>Cerrar</button></div></div>`,
    seccion:`<section class="${cls}"><h2>{{t}}</h2><p>{{x}}</p><a href="#">Empezar 🚀</a></section>`
  };
  compFiles.html=bodies[type].replaceAll('{{t}}',esc(title)).replaceAll('{{x}}',esc(text));
  compFiles.css=`.${cls}{font-family:system-ui,sans-serif;background:linear-gradient(135deg,#0d0a2e,#141034);color:#e8e6ff;border:1px solid #22d3ee;border-radius:16px;padding:1.2rem;box-shadow:0 0 18px rgba(34,211,238,.25)}
.${cls} h3,.${cls} h2{margin-top:0}.${cls} p{color:#a5a0d8}
.${cls} button,.${cls} a{background:linear-gradient(90deg,#22d3ee,#f472b6);color:#0b0618;border:0;border-radius:999px;padding:.55rem 1.1rem;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}
.${cls} input{display:block;width:100%;margin:.5rem 0;padding:.55rem;border-radius:10px;border:1px solid #22d3ee;background:#07051a;color:#e8e6ff}
.${cls} nav-row{display:flex;justify-content:space-between}`;
  if(type==='navbar') compFiles.css+=`\n.${cls}{display:flex;justify-content:space-between;align-items:center}.`;
  compFiles.js=`// ${compName} — generado por Urukais KLick\ndocument.querySelector('.${cls}')?.addEventListener('click',()=>console.log('⚡ ${compName} pulsado'));`;
  $('#comp-preview').innerHTML='<style>'+compFiles.css+'</style>'+compFiles.html;
  showCompCode('html');
}
let compTab='html';
function showCompCode(tab){
  compTab=tab;
  $$('.code-tabs button[data-ct]').forEach(b=>b.classList.toggle('active',b.dataset.ct===tab));
  $('#comp-code').textContent=compFiles[tab];
}
$('#comp-form').addEventListener('submit', e=>{e.preventDefault();buildComponent();$('#comp-download').disabled=false;toast('🧩 Componente generado');});
$$('.code-tabs button[data-ct]').forEach(b=>b.addEventListener('click',()=>showCompCode(b.dataset.ct)));
$('#comp-copy').addEventListener('click', ()=>copyText(compFiles[compTab]));
$('#comp-download').addEventListener('click', ()=>{
  const cls=compName.replace(/([a-z])([A-Z])/g,'$1-$2').toLowerCase();
  download(compName+'.zip', makeZip([
    {name:`${compName}/${compName}.html`,content:compFiles.html},
    {name:`${compName}/${cls}.css`,content:compFiles.css},
    {name:`${compName}/${compName}.js`,content:compFiles.js},
  ]));
});
buildComponent();

/* ---------- 6 · MARKDOWN → HTML ---------- */
function mdToHtml(md){
  let fmTitle='';
  const fm=md.match(/^---\n([\s\S]*?)\n---\n?/);
  if(fm){ const tm=fm[1].match(/^title:\s*(.+)$/m); if(tm) fmTitle=tm[1].trim().replace(/^["']|["']$/g,''); md=md.slice(fm[0].length); }
  const lines=md.split('\n'); let html='',inList=false,inCode=false,inTable=false,tableHead=false,codeBuf=[];
  const inline=s=>esc(s)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g,'<img alt="$1" src="$2" style="max-width:100%;border-radius:12px">')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<em>$2</em>')
    .replace(/`([^`]+)`/g,'<code>$1</code>');
  for(const line of lines){
    if(line.trim().startsWith('```')){
      if(inCode){ html+='<pre>'+esc(codeBuf.join('\n'))+'</pre>'; codeBuf=[]; inCode=false; }
      else inCode=true;
      continue;
    }
    if(inCode){ codeBuf.push(line); continue; }
    if(/^\s*\|/.test(line)&&/\|\s*$/.test(line.trim())){
      const cells=line.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
      if(cells.every(c=>/^:?-{2,}:?$/.test(c))) continue;
      if(!inTable){html+='<table>';inTable=true;}
      const tag=tableHead?'td':'th';
      html+='<tr>'+cells.map(c=>`<${tag}>`+inline(c)+`</${tag}>`).join('')+'</tr>'; tableHead=true; continue;
    }
    if(inTable){html+='</table>';inTable=false;tableHead=false;}
    if(/^\s*[-*+] /.test(line)){ if(!inList){html+='<ul>';inList=true;} const item=line.replace(/^\s*[-*+] /,''); const task=item.match(/^\[( |x|X)\]\s+(.*)$/); html+='<li>'+(task?`<input type="checkbox" disabled ${/x/i.test(task[1])?'checked':''}> `+inline(task[2]):inline(item))+'</li>'; continue; }
    if(inList){ html+='</ul>'; inList=false; }
    if(/^### /.test(line)) html+='<h3>'+inline(line.slice(4))+'</h3>';
    else if(/^## /.test(line)) html+='<h2>'+inline(line.slice(3))+'</h2>';
    else if(/^# /.test(line)) html+='<h1>'+inline(line.slice(2))+'</h1>';
    else if(/^> /.test(line)) html+='<blockquote>'+inline(line.slice(2))+'</blockquote>';
    else if(/^---+$/.test(line.trim())) html+='<hr>';
    else if(line.trim()) html+='<p>'+inline(line)+'</p>';
  }
  if(inTable) html+='</table>';
  if(inList) html+='</ul>';
  if(inCode) html+='<pre>'+esc(codeBuf.join('\n'))+'</pre>';
  return (fmTitle?'<h1>'+esc(fmTitle)+'</h1>':'')+html;
}
const MD_SAMPLE=`---
title: Mi artículo del futuro 🚀
date: 2026-12-06
tags: web, futuro
---

# Mi artículo del futuro 🚀

Bienvenido a **Urukais KLick**. Este texto en *Markdown* se convierte en HTML al instante.

## Ventajas

- Rápido y sin servidor
- Sin registro
- Estilo anime-futurista incluido

> «El futuro se escribe un KLick a la vez.»

Visita el [perfil de Urukais](https://github.com/urukaisk-maker) y prueba el \`código\` inline.`;
$('#md-input').value=MD_SAMPLE;
function renderMD(){
  const md=$('#md-input').value;
  $('#md-preview').innerHTML=mdToHtml(md)||'<p>Escribe algo… ✍️</p>';
  const words=md.trim()?md.trim().split(/\s+/).length:0;
  $('#md-count').textContent=words+' palabras · '+md.length+' caracteres';
}
$('#md-input').addEventListener('input',renderMD); renderMD();
$$('[data-md]').forEach(b=>b.addEventListener('click',()=>{
  const ta=$('#md-input'); const insert=b.dataset.md;
  const start=ta.selectionStart;
  ta.value=ta.value.slice(0,start)+insert+ta.value.slice(start);
  ta.focus(); ta.selectionStart=ta.selectionEnd=start+insert.length; renderMD();
}));
$('#md-download').addEventListener('click', ()=>{
  const body=mdToHtml($('#md-input').value);
  download('contenido.html',`<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Contenido — Urukais KLick</title>
<style>body{font-family:system-ui;max-width:760px;margin:2rem auto;padding:0 1rem;line-height:1.65;color:#221b4d;background:#f5f3ff}h1{border-bottom:3px solid #ec4899}h2{color:#6d28d9}blockquote{border-left:4px solid #06b6d4;background:#ecfeff;padding:.4rem 1rem}code{background:#ede9fe;padding:.1em .3em;border-radius:5px}pre{background:#1e1b4b;color:#a5f3fc;padding:1rem;border-radius:10px;overflow:auto}img{max-width:100%}</style></head>
<body><main>${body}</main><footer><small>Generado con Urukais KLick · Manuel Casimiro Carrasco</small></footer></body></html>`,'text/html');
  toast('⬇️ HTML descargado');
});

/* ---------- 7 · MONITOR ---------- */
const MON_KEY='urukais-monitor-v1';
let sites=[];
try{ sites=JSON.parse(localStorage.getItem(MON_KEY)||'null')||[
  {id:1,name:'GitHub Pages (demo)',url:'https://urukaisk-maker.github.io',history:[]},
  {id:2,name:'GitHub (demo)',url:'https://github.com',history:[]},
];}catch{ sites=[]; }
function saveSites(){ try{localStorage.setItem(MON_KEY,JSON.stringify(sites));}catch{} }
function renderSites(){
  const box=$('#mon-list');
  if(!sites.length){ box.innerHTML='<div class="glass">Sin sitios vigilados. Añade el primero 👈</div>'; return; }
  box.innerHTML=sites.map(s=>{
    const last=s.history[s.history.length-1];
    const dot=!last?'unknown':last.ok?'ok':last.cors?'unknown':'bad';
    const label=!last?'Sin comprobar':last.ok?`✅ Online · ${last.ms} ms`:last.cors?'⚠️ Sin acceso CORS (usa la versión Node)':'🔴 No responde';
    const total=s.history.length, oks=s.history.filter(h=>h.ok).length;
    const uptimeTxt=total?Math.round(oks/total*100)+'%':'—';
    const pts=s.history.filter(h=>h.ok).map(h=>h.ms);
    const spark=pts.length>1?(()=>{const max=Math.max(...pts,1);const step=100/(pts.length-1);return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#22d3ee" stroke-width="2" points="${pts.map((v,i)=>`${(i*step).toFixed(1)},${(26-(v/max)*22).toFixed(1)}`).join(' ')}"/></svg>`;})():'';
    return `<div class="mon-item"><div class="top"><b><span class="dot ${dot}"></span>${esc(s.name)}</b>
      <span><button class="btn small" data-check="${s.id}">🔄 Comprobar</button> <button class="btn small ghost" data-del="${s.id}">🗑️</button></span></div>
      <span>${esc(label)} · ⏱️ uptime <b>${uptimeTxt}</b></span>${spark}<small>${esc(s.url)}${last?` · última comprobación: ${new Date(last.at).toLocaleString('es-ES')}`:''} · ${s.history.length} comprobación(es)</small></div>`;
  }).join('');
}
async function checkSite(site){
  const t0=performance.now(); let rec;
  try{
    const ctrl=new AbortController(); const to=setTimeout(()=>ctrl.abort(),8000);
    await fetch(site.url,{mode:'no-cors',signal:ctrl.signal}); clearTimeout(to);
    rec={at:Date.now(),ok:true,ms:Math.round(performance.now()-t0)};
  }catch{
    rec={at:Date.now(),ok:false,cors:true,ms:Math.round(performance.now()-t0)};
  }
  site.history.push(rec); if(site.history.length>50) site.history=site.history.slice(-50);
  saveSites(); renderSites(); return rec;
}
$('#mon-form').addEventListener('submit', async e=>{
  e.preventDefault();
  const name=$('#mon-name').value.trim(), url=$('#mon-url').value.trim();
  if(!name||!url) return;
  const site={id:Date.now(),name,url:new URL(url).href,history:[]};
  sites.unshift(site); saveSites();
  const slack=$('#mon-slack').value.trim();
  if(slack) localStorage.setItem('urukais-slack-webhook',slack);
  await checkSite(site);
  $('#mon-name').value=''; $('#mon-url').value='';
  toast('📡 Sitio añadido y comprobado');
});
$('#mon-checkall').addEventListener('click', async ()=>{
  for(const s of sites) await checkSite(s);
  toast('🔄 Comprobación completada');
});
$('#mon-list').addEventListener('click', async e=>{
  const c=e.target.closest('[data-check]'), d=e.target.closest('[data-del]');
  if(c){ const s=sites.find(x=>x.id==c.dataset.check); if(s) await checkSite(s); }
  if(d){ sites=sites.filter(x=>x.id!=d.dataset.del); saveSites(); renderSites(); toast('🗑️ Sitio eliminado'); }
});
$('#mon-export').addEventListener('click', ()=>download('monitor-historial.json',JSON.stringify(sites,null,2),'application/json'));
let monTimer=null;
$('#mon-auto')?.addEventListener('change', e=>{
  if(e.target.checked){ monTimer=setInterval(async ()=>{ for(const s of sites) await checkSite(s); },30000); toast('📡 Auto-comprobación cada 30s'); }
  else { clearInterval(monTimer); toast('📡 Auto-comprobación desactivada'); }
});
renderSites();

/* ---------- 8 · INFORME PARA CLIENTES ---------- */
function syncRepLabels(){ ['perf','a11y','seo','bp'].forEach((k,i)=>$('#r'+(i+1)+'v').textContent=$('#rep-'+k).value); }
['perf','a11y','seo','bp'].forEach(k=>$('#rep-'+k).addEventListener('input',syncRepLabels));
$('#rep-date').value=new Date().toISOString().slice(0,10);
let repHTML='';
$('#rep-form').addEventListener('submit', e=>{
  e.preventDefault(); syncRepLabels();
  const client=$('#rep-client').value.trim(), project=$('#rep-project').value.trim(), date=$('#rep-date').value;
  const m=[['Rendimiento',$('#rep-perf').value],['Accesibilidad',$('#rep-a11y').value],['SEO',$('#rep-seo').value],['Buenas prácticas',$('#rep-bp').value]];
  const avg=Math.round(m.reduce((a,x)=>a+ +x[1],0)/4);
  const bars=m.map(([n,v])=>`<p><b>${n}:</b> ${v}/100</p><div class="rbar"><i style="width:${v}%"></i></div>`).join('');
  const recs=[];
  if(+$('#rep-perf').value<70) recs.push('Rendimiento: convierte imágenes a AVIF/WebP con srcset, pon width/height (CLS) y el hero con fetchpriority="high" (LCP ≤ 2,5s).');
  if(+$('#rep-perf').value<70) recs.push('Reduce el JS total a <200KB comprimidos y usa defer/code-splitting (INP ≤ 200ms).');
  if(+$('#rep-a11y').value<70) recs.push('Accesibilidad: alt en imágenes, un único <h1> y etiquetas en todos los formularios.');
  if(+$('#rep-seo').value<70) recs.push('SEO: title, meta description, canonical y Open Graph en todas las páginas.');
  if(!recs.length) recs.push('Sin puntos débiles: mantén el presupuesto de rendimiento y vigila con el monitor tras cada despliegue.');
  const uptimeV=$('#rep-uptime')?.value||'—', incV=$('#rep-incidents')?.value||'0';
  const estado=`Nota media ${avg}/100 · Uptime ${uptimeV}% · Incidencias: ${incV}`;
  const body=`<h2>📊 Informe de proyecto web</h2>
    <p><b>Cliente:</b> ${esc(client)}<br><b>Proyecto:</b> ${esc(project)}<br><b>Fecha:</b> ${esc(date)}</p><p><b>Estado general:</b> ${esc(estado)}</p>
    <p style="font-size:2.2rem;font-weight:900">Nota media: ${avg}/100</p>${bars}
    <h3>👁️ Visibilidad inteligente y velocidad de navegación</h3>
    <p><b>${$('#rep-ai-llms')?.checked?'Activado':'Recomendado'} · Guía oficial de su web para asistentes de IA:</b> resumen ordenado de su empresa y páginas principales, para que la IA no invente datos. <small>(llms.txt)</small></p>
    <p><b>${$('#rep-ai-jsonld')?.checked?'Activado':'Recomendado'} · Etiquetas de contexto para destacar en Google:</b> ficha técnica invisible por página, coincidente con el contenido visible. <small>(JSON-LD)</small></p>
    <p><b>${$('#rep-ai-spec')?.checked?'Activado':'Recomendado'} · Navegación instantánea entre secciones:</b> el navegador prepara las páginas probables antes del clic; formularios y zonas sensibles quedan fuera. <small>(Speculation Rules)</small></p>
    <p><small>Base técnica óptima y ventaja competitiva: facilita la lectura por buscadores y navegadores modernos, sin promesas de posiciones concretas en rankings.</small></p>
    <h3>✅ Recomendaciones automáticas (Core Web Vitals 2026)</h3><ul>${recs.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>
    <h3>Notas y siguientes pasos</h3><p>${esc($('#rep-notes').value).replaceAll('\n','<br>')}</p>
    <p><small>Informe generado con Urukais KLick · Manuel Casimiro Carrasco</small></p>`;
  $('#rep-preview').innerHTML=body;
  repHTML=`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe ${esc(project)}</title><style>body{font-family:system-ui;max-width:760px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#221b4d}.rbar{height:12px;background:#ede9fe;border-radius:99px}.rbar i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#ec4899);border-radius:99px}h2{color:#6d28d9}</style></head><body>${body}</body></html>`;
  $('#rep-download').disabled=false; $('#rep-print').disabled=false;
  toast('📊 Informe generado');
});
$('#rep-download').addEventListener('click', ()=>download('informe-cliente.html',repHTML,'text/html'));
$('#rep-print').addEventListener('click', ()=>window.print());
syncRepLabels();


/* ---------- 11 · SITEMAP + ROBOTS ---------- */
let seoCurrent = { name: 'sitemap.xml', text: '' };
function buildSeoFiles() {
  const base = ($('#seo-url').value || '').trim().replace(/\/+$/, '');
  const pages = ($('#seo-pages').value || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const extra = ($('#seo-exclude').value || '').split(',').map((x) => x.trim()).filter(Boolean);
  const SENS = /(404|login|logout|sign-?in|sign-?up|register|registro|cart|carrito|checkout|admin|dashboard|privado|private|draft|borrador|api)/i;
  const incl = [], excl = [];
  for (const rel0 of pages) {
    const rel = rel0.replace(/^\//, '');
    const bn = rel.split('/').pop();
    if (bn === '404.html' || bn === 'informe-cliente.html' || SENS.test(rel) || extra.some((x) => rel.includes(x))) { excl.push(rel); continue; }
    incl.push(rel === 'index.html' ? base + '/' : rel.endsWith('/index.html') ? base + '/' + rel.slice(0, -'index.html'.length) : base + '/' + rel);
  }
  incl.sort();
  const today = new Date().toISOString().slice(0, 10);
  const escX = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${incl.map((u) => `  <url>\n    <loc>${escX(u)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join('\n')}\n</urlset>`;
  const disallows = [...new Set(['/admin/', '/api/', '/carrito/', '/checkout/', '/dashboard/', '/login', '/logout', '/privado/', '/private/', '/registro', ...excl.map((r) => '/' + r)])].sort();
  const robots = `# Generado con Urukais KLick (scripts/seo-files.js)\nUser-agent: *\nAllow: /\n${disallows.map((d) => `Disallow: ${d}`).join('\n')}\n\nSitemap: ${base}/sitemap.xml`;
  seoCurrent = { name: 'sitemap.xml', text: sitemap };
  $('#seo-code').textContent = sitemap;
  $$('#panel-seo [data-st]').forEach((b) => b.classList.toggle('active', b.dataset.st === 'sitemap'));
  $('#seo-badge').textContent = `✔ ${incl.length} URL(s) incluida(s) · ${excl.length} excluida(s)${excl.length ? ' (' + excl.join(', ') + ')' : ''}. En la CLI, <lastmod> usa la fecha real de cada archivo.`;
  return { sitemap, robots };
}
$('#seo-form')?.addEventListener('submit', (e) => { e.preventDefault(); buildSeoFiles(); toast('🗺️ Sitemap y robots generados'); });
$$('#panel-seo [data-st]').forEach((b) => b.addEventListener('click', () => {
  const built = buildSeoFiles();
  seoCurrent = b.dataset.st === 'robots' ? { name: 'robots.txt', text: built.robots } : { name: 'sitemap.xml', text: built.sitemap };
  $('#seo-code').textContent = seoCurrent.text;
  $$('#panel-seo [data-st]').forEach((x) => x.classList.toggle('active', x === b));
}));
$('#seo-copy')?.addEventListener('click', () => copyText(seoCurrent.text));
$('#seo-download')?.addEventListener('click', () => download(seoCurrent.name, seoCurrent.text));
buildSeoFiles();

/* ---------- 12 · PAQUETE DE ENTREGA ---------- */
let bundleFiles = []; // [{name, content}]
$('#bundle-files')?.addEventListener('change', async (e) => {
  bundleFiles = [];
  for (const f of e.target.files) bundleFiles.push({ name: f.webkitRelativePath || f.name, content: await f.text() });
  $('#bundle-count').textContent = bundleFiles.length ? `✔ ${bundleFiles.length} archivo(s) cargado(s).` : '';
});
const BUNDLE_SENSITIVE = (base) => (/^\.env($|\.)/.test(base) && base !== '.env.example') || /\.(key|pem|p12|pfx|bak|orig|log)$/i.test(base) || /^id_(rsa|ed25519|ecdsa|dsa)/i.test(base);
function runBundleWeb() {
  const result = $('#bundle-result');
  if (!bundleFiles.length) { result.innerHTML = '<p class="hint">⚠️ Primero carga los archivos de tu proyecto.</p>'; return; }
  const force = $('#bundle-force').checked;
  const clean = (n) => n.replace(/^\.\//, '');
  const names = bundleFiles.map((f) => clean(f.name));
  const nameSet = new Set(names);
  const htmls = bundleFiles.filter((f) => /\.html?$/i.test(f.name));
  // Puerta 1 · auditoría (la peor página manda, como el informe global de la CLI)
  let auditScore = 100, auditWorst = '';
  for (const f of htmls) { const s = runAudit(f.content).score; if (s < auditScore) { auditScore = s; auditWorst = f.name; } }
  const auditOk = auditScore >= 50;
  // Puerta 2 · enlaces (escaneo ligero sobre el conjunto de archivos cargados)
  const broken = [], warns = [];
  for (const f of htmls) {
    const ids = new Set([...f.content.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]));
    const tagRe = /<(a|link|img|script|iframe|source|form)\b[^>]*>/gi; let m;
    while ((m = tagRe.exec(f.content))) {
      const tag = m[1].toLowerCase(), attrs = m[0];
      const get = (n) => (attrs.match(new RegExp(n + '\\s*=\\s*["\']([^"\']*)["\']', 'i')) || [])[1] || '';
      const ref = (tag === 'form' ? get('action') : get('href') || get('src')).trim();
      if (!ref) continue;
      if (tag === 'a' && /_blank/i.test(get('target')) && !/\bnoopener\b/i.test(get('rel'))) warns.push(`${f.name} → ${ref}: sin rel="noopener"`);
      if (/^javascript:/i.test(ref)) { warns.push(`${f.name} → ${ref}: esquema javascript:`); continue; }
      if (/^data:/i.test(ref)) { if (!((tag === 'img' || (tag === 'link' && /icon/i.test(get('rel')))) && /^data:image\//i.test(ref))) warns.push(`${f.name} → ${ref}: esquema data:`); continue; }
      if (/^(mailto:|tel:)/i.test(ref)) continue;
      if (ref.startsWith('#')) { if (ref.length > 1 && !ids.has(ref.slice(1))) broken.push(`${f.name} → ${ref}: ancla sin destino`); continue; }
      if (/^(https?:)?\/\//i.test(ref)) { if (/^http:\/\//i.test(ref)) warns.push(`${f.name} → ${ref}: externo por HTTP`); continue; }
      const p = (ref.split('#')[0].split('?')[0] || '').replace(/^\.\//, '');
      if (!p) continue;
      if (ref.startsWith('/')) { warns.push(`${f.name} → ${ref}: ruta absoluta`); continue; }
      if (!nameSet.has(p) && !nameSet.has(p.replace(/\/$/, '') + '/index.html')) broken.push(`${f.name} → ${ref}: destino fuera del paquete`);
    }
  }
  const linksOk = broken.length === 0 && warns.length === 0;
  const excluded = names.filter((n) => BUNDLE_SENSITIVE(n.split('/').pop()));
  // SEO (módulo 11) si hay URL
  const base = ($('#bundle-url').value || '').trim().replace(/\/+$/, '');
  let seoFiles = [];
  if (base && htmls.length) {
    const SENS = /(404|login|logout|sign-?in|sign-?up|register|registro|cart|carrito|checkout|admin|dashboard|privado|private|draft|borrador|api)/i;
    const incl = [], excl = [];
    for (const f of htmls) {
      const rel = clean(f.name), bn = rel.split('/').pop();
      if (bn === '404.html' || bn === 'informe-cliente.html' || SENS.test(rel)) { excl.push(rel); continue; }
      incl.push(rel === 'index.html' ? base + '/' : rel.endsWith('/index.html') ? base + '/' + rel.slice(0, -'index.html'.length) : base + '/' + rel);
    }
    incl.sort();
    const today = new Date().toISOString().slice(0, 10);
    const escX = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${incl.map((u) => `  <url>\n    <loc>${escX(u)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join('\n')}\n</urlset>`;
    const disallows = [...new Set(['/admin/', '/api/', '/carrito/', '/checkout/', '/dashboard/', '/login', '/logout', '/privado/', '/private/', '/registro', ...excl.map((r) => '/' + r)])].sort();
    const robots = `# Generado con Urukais KLick (scripts/seo-files.js)\nUser-agent: *\nAllow: /\n${disallows.map((d) => `Disallow: ${d}`).join('\n')}\n\nSitemap: ${base}/sitemap.xml`;
    seoFiles = [{ name: 'sitemap.xml', content: sitemap }, { name: 'robots.txt', content: robots }];
  }
  const gatesOk = auditOk && linksOk;
  const row = (ok, label, detail) => `<p>${ok ? '✔' : '✘'} <b>${label}</b> — ${detail}</p>`;
  result.innerHTML =
    row(auditOk, '🔍 Auditoría', htmls.length ? `peor página: ${esc(auditWorst)} con ${auditScore}/100 (umbral 50)` : 'sin páginas HTML cargadas') +
    row(linksOk, '🔗 Enlaces', `${broken.length} roto(s) · ${warns.length} aviso(s)`) +
    (excluded.length ? `<p>⚠️ Excluidos del paquete por sensibles: ${excluded.map(esc).join(', ')}</p>` : '') +
    (seoFiles.length ? '<p>✔ 🗺️ sitemap.xml + robots.txt generados para el paquete</p>' : '') +
    (broken.length ? '<ul>' + broken.slice(0, 8).map((b) => `<li><code>${esc(b)}</code></li>`).join('') + '</ul>' : '') +
    (gatesOk || force
      ? `<p><b>🎉 Puertas ${gatesOk ? 'en verde' : 'forzadas'}: descargando el paquete…</b></p>`
      : '<p><b>❌ Puerta cerrada:</b> corrige lo anterior o marca «Forzar» (como <code>--force</code> en la CLI).</p>');
  if (!gatesOk && !force) return;
  const report = { generatedAt: new Date().toISOString(), project: 'web', url: base || null, forced: !gatesOk, steps: { audit: { score: auditScore, ok: auditOk }, links: { broken: broken.length, warnings: warns.length, ok: linksOk }, seo: { ok: seoFiles.length > 0 } }, excluded, files: names };
  const entries = bundleFiles.filter((f) => !BUNDLE_SENSITIVE(f.name.split('/').pop())).map((f) => ({ name: clean(f.name), content: f.content }));
  entries.push(...seoFiles, { name: 'bundle-report.json', content: JSON.stringify(report, null, 2) + '\n' });
  const blob = makeZip(entries);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `paquete-${new Date().toISOString().slice(0, 10)}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('📦 Paquete descargado');
}
$('#bundle-form')?.addEventListener('submit', (e) => { e.preventDefault(); runBundleWeb(); });
/* ---------- 13 · COMPARATIVA Y FRESCURA ---------- */
let diffFiles = []; // [{name, lastModified}]
$('#diff-files')?.addEventListener('change', (e) => {
  diffFiles = [...e.target.files].map((f) => ({ name: f.webkitRelativePath || f.name, lastModified: f.lastModified }));
  $('#diff-count').textContent = diffFiles.length ? `✔ ${diffFiles.length} archivo(s) cargado(s) para la frescura.` : '';
});
const DIFF_ARTIFACT = (base) => /^(informe|audit).*\.(json|md|html)$/i.test(base) || ['sitemap.xml', 'robots.txt', 'llms.txt', 'structured-data.json', 'informe-cliente.html', 'bundle-report.json'].includes(base);
function runDiffWeb() {
  const result = $('#diff-result');
  const parse = (id) => {
    const t = ($(id).value || '').trim();
    if (!t) return null;
    const d = JSON.parse(t);
    if (!Array.isArray(d.results) || typeof d.score !== 'number') throw new Error('formato');
    return d;
  };
  let nuevo, anterior;
  try { nuevo = parse('#diff-new'); anterior = parse('#diff-old'); }
  catch { result.innerHTML = '<p class="hint">⚠️ Algún JSON no es válido. Pega la salida de <code>scripts/audit.js</code> (<code>informe.json</code>).</p>'; return; }
  if (!nuevo) { result.innerHTML = '<p class="hint">⚠️ Pega al menos el JSON actual.</p>'; return; }
  const normMsg = (m) => String(m || '').replace(/(?:\/[\w.\-]+){2,}/g, (x) => '/' + x.split('/').pop()).replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
  const collect = (a) => {
    const map = new Map();
    for (const r of a.results) {
      const base = String(r.file || '').split(/[\\/]/).pop();
      for (const i of r.issues || []) {
        const k = `${base}|${i.category || ''}|${normMsg(i.message)}`;
        const prev = map.get(k);
        if (prev) prev.count++;
        else map.set(k, { file: base, category: i.category || '', message: i.message, count: 1 });
      }
    }
    return map;
  };
  const total = (a) => (a.results || []).reduce((x, r) => x + (r.issues || []).length, 0);
  let html = '';
  const resumen = [];
  if (anterior) {
    const oldMap = collect(anterior), newMap = collect(nuevo);
    const resueltas = [...oldMap.values()].filter((v, i, arr) => !newMap.has([...oldMap.keys()][i]));
    const nuevas = [], persistentes = [];
    for (const [k, v] of newMap) (oldMap.has(k) ? persistentes : nuevas).push(v);
    const delta = nuevo.score - anterior.score;
    const cats = [...new Set([...Object.keys(anterior.summary || {}), ...Object.keys(nuevo.summary || {})])];
    html += `<p><b>Puntuación:</b> ${anterior.score} → ${nuevo.score} <b>(${delta > 0 ? '+' : ''}${delta})</b> · Avisos: ${total(anterior)} → ${total(nuevo)}</p>`;
    if (cats.length) html += '<table><tr><th>Categoría</th><th>Antes</th><th>Ahora</th></tr>' + cats.map((c) => `<tr><td>${esc(c)}</td><td>${(anterior.summary || {})[c] || 0}</td><td>${(nuevo.summary || {})[c] || 0}</td></tr>`).join('') + '</table>';
    const list = (label, arr) => `<h4>${label} (${arr.length})</h4>` + (arr.length ? '<ul>' + arr.slice(0, 12).map((i) => `<li><code>[${esc(i.category)}] ${esc(i.file)}: ${esc(i.message)}</code></li>`).join('') + '</ul>' + (arr.length > 12 ? `<p class="hint">… y ${arr.length - 12} más</p>` : '') : '<p class="hint">(ninguna)</p>');
    html += list('✅ Resueltas', resueltas) + list('🆕 Nuevas', nuevas) + list('🔁 Persistentes', persistentes);
    resumen.push(delta > 0 ? `La puntuación subió de ${anterior.score} a ${nuevo.score} (+${delta} puntos).` : delta < 0 ? `La puntuación bajó de ${anterior.score} a ${nuevo.score} (${delta} puntos): conviene revisar qué cambió.` : `La puntuación se mantiene en ${nuevo.score}/100.`);
    if (resueltas.length) resumen.push(`Se corrigieron ${resueltas.length} aviso(s).`);
    if (nuevas.length) resumen.push(`Han aparecido ${nuevas.length} aviso(s) nuevo(s) por atender.`);
    if (persistentes.length) resumen.push(`Siguen pendientes ${persistentes.length} aviso(s) conocidos.`);
  } else {
    html += `<p><b>Puntuación actual:</b> ${nuevo.score}/100 · ${total(nuevo)} aviso(s)</p><p class="hint">Sin JSON anterior: pega también la auditoría previa para ver resueltas/nuevas/persistentes.</p>`;
    resumen.push(`Puntuación actual: ${nuevo.score}/100 con ${total(nuevo)} aviso(s).`);
  }
  if (diffFiles.length) {
    const arts = diffFiles.filter((f) => DIFF_ARTIFACT(f.name.split('/').pop()));
    const srcs = diffFiles.filter((f) => !DIFF_ARTIFACT(f.name.split('/').pop()));
    const newest = srcs.reduce((a, f) => Math.max(a, f.lastModified), 0);
    const now = Date.now();
    if (arts.length) {
      html += '<h4>🕒 Frescura</h4><ul>' + arts.sort((a, b) => b.lastModified - a.lastModified).map((f) => {
        const dias = Math.floor((now - f.lastModified) / 86400000);
        const stale = f.lastModified < newest || dias > 30;
        return `<li>${stale ? '⚠️' : '✔'} <code>${esc(f.name)}</code> — ${new Date(f.lastModified).toISOString().slice(0, 10)} (${dias} d) · ${stale ? 'desactualizado' : 'fresco'}</li>`;
      }).join('') + '</ul>';
      const staleNames = arts.filter((f) => f.lastModified < newest || (now - f.lastModified) / 86400000 > 30).map((f) => f.name);
      if (staleNames.length) resumen.push(`Ojo: ${staleNames.join(', ')} puede estar desactualizado tras los últimos cambios.`);
    }
  }
  html += '<h4>📝 Resumen para el cliente</h4><ul>' + resumen.map((r) => `<li>${esc(r)}</li>`).join('') + '</ul>';
  result.innerHTML = html;
}
$('#diff-form')?.addEventListener('submit', (e) => { e.preventDefault(); runDiffWeb(); toast('📊 Auditorías comparadas'); });


/* ---------- 10 · VERIFICADOR DE ENLACES ---------- */
function checkLinksWeb() {
  const html = $('#links-html').value || '';
  const files = new Set(($('#links-files').value || '').split('\n').map((x) => x.trim().replace(/^\.?\//, '')).filter(Boolean));
  const ids = new Set([...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]));
  const tagRe = /<(a|link|img|script|iframe|source|form)\b[^>]*>/gi;
  const broken = [], warns = [], unchecked = [];
  let total = 0, m;
  while ((m = tagRe.exec(html))) {
    const tag = m[1].toLowerCase(), attrs = m[0];
    const get = (n) => (attrs.match(new RegExp(n + '\\s*=\\s*["\']([^"\']*)["\']', 'i')) || [])[1] || '';
    const ref = (tag === 'form' ? get('action') : get('href') || get('src')).trim();
    if (!ref) continue;
    total++;
    if (tag === 'a' && /_blank/i.test(get('target')) && !/\bnoopener\b/i.test(get('rel'))) warns.push(ref + ': target="_blank" sin rel="noopener"');
    if (/^javascript:/i.test(ref)) { warns.push(ref + ': esquema javascript: peligroso'); continue; }
    if (/^data:/i.test(ref)) { if (!((tag === 'img' || (tag === 'link' && /icon/i.test(get('rel')))) && /^data:image\//i.test(ref))) warns.push(ref + ': esquema data: a revisar'); continue; }
    if (/^(mailto:|tel:)/i.test(ref)) continue;
    if (ref.startsWith('#')) { if (ref.length > 1 && !ids.has(ref.slice(1))) broken.push(ref + ': ancla sin destino (id inexistente)'); continue; }
    if (/^(https?:)?\/\//i.test(ref)) { if (/^http:\/\//i.test(ref)) warns.push(ref + ': recurso externo por HTTP (sin HTTPS)'); if ((tag === 'script' || (tag === 'link' && /stylesheet/i.test(get('rel')))) && !get('integrity')) warns.push(ref + ': recurso externo sin SRI (integrity)'); continue; }
    const pathPart = (ref.split('#')[0].split('?')[0] || '').replace(/^\//, '').replace(/^\.\//, '');
    if (!pathPart) continue;
    if (ref.startsWith('/')) warns.push(ref + ': ruta absoluta (depende de la base del hosting)');
    if (files.size) { if (!files.has(pathPart) && !files.has(pathPart.replace(/\/$/, '') + '/index.html')) broken.push(ref + ': destino no está en tu lista de archivos'); }
    else unchecked.push(ref);
  }
  $('#links-result').innerHTML =
    `<p><b>🔗 ${total} referencia(s)</b> revisadas · ✘ ${broken.length} roto(s) · ⚠️ ${warns.length} aviso(s)${unchecked.length ? ` · ❔ ${unchecked.length} sin verificar (sin lista de archivos)` : ''}</p>` +
    (broken.length ? '<h4>✘ Rotos</h4><ul>' + broken.map((b) => `<li><code>${esc(b)}</code></li>`).join('') + '</ul>' : '<p>✅ Sin enlaces rotos.</p>') +
    (warns.length ? '<h4>⚠️ Avisos de seguridad</h4><ul>' + warns.map((w) => `<li><code>${esc(w)}</code></li>`).join('') + '</ul>' : '') +
    (unchecked.length ? '<p class="hint">Sin lista de archivos solo puedo verificar anclas y seguridad; usa la CLI (<code>node scripts/link-check.js &lt;carpeta&gt;</code>) para comprobar destinos en disco.</p>' : '');
}
$('#links-form')?.addEventListener('submit', (e) => { e.preventDefault(); checkLinksWeb(); toast('🔗 Enlaces comprobados'); });

/* ---------- 9 · IA READY + SPECULATION ---------- */
const aiFiles={llms:'',jsonld:'',spec:''}; let aiTab='llms';
function buildAiReady(){
  const name=$('#ai-name').value.trim()||'Mi web', desc=$('#ai-desc').value.trim(), base=($('#ai-url').value.trim()||'https://example.com').replace(/\/$/,'');
  const pages=$('#ai-pages').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const [tx,href]=l.split('|').map(s=>s.trim()); return {text:tx||href, href:href||'#'};});
  const wantL=$('#ai-llms').checked, wantJ=$('#ai-jsonld').checked, wantS=$('#ai-spec').checked;
  aiFiles.llms=`# ${name}\n\n> ${desc}\n\nURL: ${base}/\n\n## Páginas principales\n${pages.map(p=>`- [${p.text}](${p.href})`).join('\n')}\n\n## Sobre esta guía\n- Resumen curado generado con Urukais KLick (módulo 9). Solo páginas principales y públicas; excluye utilitarias (404, login, carrito) y rutas bloqueadas en robots.txt.\n`;
  aiFiles.jsonld=JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name,description:desc,url:base+'/',inLanguage:'es',publisher:{'@type':'Organization',name:'Urukais KLick'}},null,2);
  const SENS=/(404|login|logout|cart|checkout|admin|download|api)/i;
  const notList=['/api/*','/*logout*','/*login*','/*cart*','/*checkout*','/*download*','/*admin*'].map(h=>({href_matches:h}));
  const specRules={prefetch:[{source:'document',where:{and:[{href_matches:'/*'},{not:notList}]}}]};
  const prePages=pages.map(p=>p.href).filter(h=>h&&!SENS.test(h)).slice(0,5);
  if(prePages.length) specRules.prerender=prePages.map(h=>({source:'document',where:{and:[{href_matches:h.startsWith('/')?h:'/'+h},{not:notList}]}}));
  aiFiles.spec=`<script type="speculationrules">\n${JSON.stringify(specRules,null,2)}\n<\/script>`;
  const parts=[];
  if(wantL) parts.push('🤖 llms.txt');
  if(wantJ) parts.push('🧾 JSON-LD');
  if(wantS) parts.push('⚡ Speculation Rules');
  $('#ai-badge').innerHTML=`Incluye: <b>${parts.join(' · ')||'(nada seleccionado)'}</b><br>🌿 Si además mantienes el HTML ligero (<300KB), el informe del módulo 8 te dará la insignia <b>Web Ligera / Bajo Consumo</b>.`;
  showAiCode(aiTab);
}
function showAiCode(tab){
  aiTab=tab;
  $$('.code-tabs button[data-at]').forEach(b=>b.classList.toggle('active',b.dataset.at===tab));
  $('#ai-code').textContent=aiFiles[tab]||'—';
}
$('#ai-form').addEventListener('submit', e=>{e.preventDefault();buildAiReady();$('#ai-download').disabled=false;toast('🤖 Archivos IA generados');});
$$('.code-tabs button[data-at]').forEach(b=>b.addEventListener('click',()=>showAiCode(b.dataset.at)));
$('#ai-copy').addEventListener('click', ()=>copyText(aiFiles[aiTab]));
$('#ai-download').addEventListener('click', ()=>{
  const files=[];
  if($('#ai-llms').checked) files.push({name:'llms.txt',content:aiFiles.llms});
  if($('#ai-jsonld').checked) files.push({name:'structured-data.json',content:aiFiles.jsonld});
  if($('#ai-spec').checked) files.push({name:'speculation-rules.html',content:aiFiles.spec+'\n'});
  download('ia-ready.zip', makeZip(files));
});
buildAiReady();
