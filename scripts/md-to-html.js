// Módulo 6: Gestor de contenido (Markdown → HTML)
// Uso: node scripts/md-to-html.js <carpeta-md> <salida>
const fs = require('fs');
const path = require('path');

const [, , input = 'contenido', output = 'dist'] = process.argv;

const esc = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function inline(s) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2">')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function mdToHtml(md) {
  let html = '';
  let inList = false;
  let inCode = false;
  let inTable = false;
  let tableHead = false;
  let buf = [];
  for (const line of md.split('\n')) {
    if (line.trim().startsWith('```')) {
      if (inCode) { html += '<pre>' + esc(buf.join('\n')) + '</pre>'; buf = []; inCode = false; }
      else inCode = true;
      continue;
    }
    if (inCode) { buf.push(line); continue; }
    // Tabla Markdown: | a | b |
    if (/^\s*\|/.test(line) && /\|\s*$/.test(line.trim())) {
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      if (!inTable) { html += '<table>'; inTable = true; }
      const tag = tableHead ? 'td' : 'th';
      html += '<tr>' + cells.map((c) => `<${tag}>` + inline(c) + `</${tag}>`).join('') + '</tr>';
      tableHead = true;
      continue;
    }
    if (inTable) { html += '</table>'; inTable = false; tableHead = false; }
    if (/^\s*[-*+] /.test(line)) {
      if (!inList) { html += '<ul>'; inList = true; }
      const item = line.replace(/^\s*[-*+] /, '');
      const task = item.match(/^\[( |x|X)\]\s+(.*)$/);
      html += '<li>' + (task
        ? `<input type="checkbox" disabled ${/x/i.test(task[1]) ? 'checked' : ''}> ` + inline(task[2])
        : inline(item)) + '</li>';
      continue;
    }
    if (inList) { html += '</ul>'; inList = false; }
    if (/^### /.test(line)) html += '<h3>' + inline(line.slice(4)) + '</h3>';
    else if (/^## /.test(line)) html += '<h2>' + inline(line.slice(3)) + '</h2>';
    else if (/^# /.test(line)) html += '<h1>' + inline(line.slice(2)) + '</h1>';
    else if (/^> /.test(line)) html += '<blockquote>' + inline(line.slice(2)) + '</blockquote>';
    else if (/^---+$/.test(line.trim())) html += '<hr>';
    else if (line.trim()) html += '<p>' + inline(line) + '</p>';
  }
  if (inTable) html += '</table>';
  if (inList) html += '</ul>';
  if (inCode) html += '<pre>' + esc(buf.join('\n')) + '</pre>';
  return html;
}

const page = (title, body) => `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>body{font-family:system-ui;max-width:760px;margin:2rem auto;padding:0 1rem;line-height:1.65;color:#221b4d;background:#f5f3ff}h1{border-bottom:3px solid #ec4899}table{border-collapse:collapse;width:100%;margin:1rem 0}th,td{border:1px solid #c4b5fd;padding:.45rem .6rem;text-align:left}th{background:#ede9fe}h2{color:#6d28d9}blockquote{border-left:4px solid #06b6d4;background:#ecfeff;padding:.4rem 1rem}code{background:#ede9fe;padding:.1em .3em;border-radius:5px}pre{background:#1e1b4b;color:#a5f3fc;padding:1rem;border-radius:10px;overflow:auto}</style>
</head>
<body>
<main>${body}</main>
<footer><small>Generado con Urukais KLick</small></footer>
</body>
</html>
`;

if (!fs.existsSync(input)) {
  console.error(`No existe la carpeta "${input}". Créala y pon tus archivos .md dentro.`);
  process.exit(1);
}
fs.mkdirSync(output, { recursive: true });
const files = fs.readdirSync(input).filter((f) => f.toLowerCase().endsWith('.md'));
if (!files.length) {
  console.error(`Sin archivos .md en "${input}".`);
  process.exit(1);
}
for (const file of files) {
  const md = fs.readFileSync(path.join(input, file), 'utf8');
  const title = md.match(/^# (.+)$/m)?.[1] || path.parse(file).name;
  const dest = path.join(output, path.parse(file).name + '.html');
  fs.writeFileSync(dest, page(title, mdToHtml(md)));
  console.log(`✔ ${file} → ${dest}`);
}
console.log(`✔ ${files.length} página(s) generadas en ${output}`);
