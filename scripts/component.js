// Módulo 5: Generador de componentes
// Uso: node scripts/component.js <NombrePascalCase>
const fs = require('fs');
const path = require('path');

const { checkNode } = require('./lib/check-env');
checkNode();
const [, , name] = process.argv;
const typeArg = (process.argv[3] && !process.argv[3].startsWith('--')) ? process.argv[3] : 'tarjeta';
const COMP_TYPES = ['tarjeta','boton','hero','formulario','navbar','faq','modal','seccion'];
const dryRun = process.argv.includes('--dry-run');

if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name) || !COMP_TYPES.includes(typeArg)) {
  console.error('Uso: node scripts/component.js <NombrePascalCase> [tipo] [--dry-run]');
  console.error(`Tipos: ${COMP_TYPES.join(' | ')}  (ej.: node scripts/component.js TarjetaProducto modal)`);
  process.exit(1);
}

const cls = name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
const root = path.join('components', name);
if (dryRun) {
  console.log(`🔍 Dry-run: se crearían en ${root}/ (${typeArg}):`);
  console.log(`  + ${name}.html\n  + ${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}.css\n  + ${name}.js`);
  process.exit(0);
}
if (fs.existsSync(root)) {
  console.error(`El componente "${name}" ya existe en ${root}. Elige otro nombre.`);
  process.exit(1);
}

const files = {
  [`${name}.html`]: (typeArg === 'modal'
    ? `<div class="${cls}-overlay"><div class="${cls}" role="dialog" aria-modal="true"><h3>Título</h3><p>Texto del modal ${name}.</p><button>Cerrar</button></div></div>\n`
    : typeArg === 'seccion'
    ? `<section class="${cls}"><h2>Título de la sección</h2><p>Texto de la sección ${name}.</p><a href="#">Empezar</a></section>\n`
    : typeArg === 'faq'
    ? `<div class="${cls}"><h3>Preguntas frecuentes</h3><details><summary>¿Pregunta?</summary><p>Respuesta de ejemplo.</p></details></div>\n`
    : `<article class="${cls}">
  <h3>Título</h3>
  <p>Texto del componente ${name} (${typeArg}).</p>
  <button>Acción</button>
</article>
`),
  [`${cls}.css`]: `.${cls} {
  font-family: system-ui, sans-serif;
  background: #141034;
  color: #e8e6ff;
  border: 1px solid #22d3ee;
  border-radius: 16px;
  padding: 1.2rem;
}
.${cls} button {
  background: linear-gradient(90deg, #22d3ee, #f472b6);
  border: 0;
  border-radius: 999px;
  padding: 0.55rem 1.1rem;
  font-weight: 700;
  cursor: pointer;
}
`,
  [`${name}.js`]: `// ${name} — generado por Urukais KLick
document.querySelector('.${cls}')?.addEventListener('click', () => console.log('⚡ ${name} pulsado'));
`,
};

for (const [file, content] of Object.entries(files)) {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

console.log(`✔ Componente "${name}" creado en ${root} (${name}.html, ${cls}.css, ${name}.js)`);
