// Módulo 1: Generador de proyectos
// Uso: node scripts/scaffold.js <landing|portafolio|tienda|blog> <nombre>
const fs = require('fs');
const path = require('path');

const TYPES = ['landing', 'portafolio', 'tienda', 'blog'];
const [, , type, name] = process.argv;

if (!TYPES.includes(type) || !name) {
  console.error(`Uso: node scripts/scaffold.js <${TYPES.join('|')}> <nombre>`);
  process.exit(1);
}

const root = path.resolve(name);
if (fs.existsSync(root)) {
  console.error(`La carpeta "${name}" ya existe.`);
  process.exit(1);
}

const titles = { landing: 'Página de aterrizaje', portafolio: 'Portafolio', tienda: 'Tienda', blog: 'Blog' };

const files = {
  'index.html': `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${titles[type]} de ${name}">
  <title>${name} | ${titles[type]}</title>
  <link rel="stylesheet" href="css/styles.css">
</head>
<body>
  <header><h1>${name}</h1></header>
  <main><section><h2>Bienvenido</h2></section></main>
  <script src="js/main.js" defer></script>
</body>
</html>
`,
  'css/styles.css': `:root { --color-primary: #1d4ed8; --color-text: #111827; }
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; color: var(--color-text); }
main { max-width: 960px; margin: 0 auto; padding: 2rem 1rem; }
`,
  'js/main.js': `document.addEventListener('DOMContentLoaded', () => {});
`,
  '.editorconfig': `root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
`,
  '.prettierrc.json': `{
  "singleQuote": true,
  "semi": true,
  "printWidth": 100
}
`,
  '.gitignore': `node_modules/
.env
dist/
`,
  'README.md': `# ${name}

${titles[type]} generada con Urukais KLick.
`,
};

for (const [file, content] of Object.entries(files)) {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

console.log(`✔ Proyecto "${name}" (${type}) creado en ${root}`);
