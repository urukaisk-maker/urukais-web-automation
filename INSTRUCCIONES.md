# ⚡ Urukais KLick — Instrucciones completas (anime-futurista)

> Herramientas de automatización para el desarrollo web profesional: desde crear un proyecto hasta revisarlo, optimizarlo, desplegarlo, vigilarlo e informar a clientes, con menos trabajo repetitivo.
>
> Proyecto creado por **Manuel Casimiro Carrasco** ([@urukaisk-maker](https://github.com/urukaisk-maker)).

Este repositorio contiene **dos formas de usar las mismas 8 herramientas**:

1. **🌐 Web** (`index.html`) — todo funciona en el navegador, sin instalar nada.
2. **💻 Terminal** (`scripts/*.js`) — los scripts Node.js originales, para automatizar de verdad.

---

## 0. Requisitos

- **Node.js 18 o superior** (`node -v` para comprobarlo)
- **npm** (incluido con Node.js)
- **Git** y, opcionalmente, **GitHub CLI** (`gh`)

## 1. Instalación

```bash
git clone https://github.com/urukaisk-maker/urukais-web-automation.git
cd urukais-web-automation
npm install
```

> `npm install` es **obligatorio** para el optimizador de imágenes por terminal, que usa `sharp`. La versión web no lo necesita: comprime con Canvas en tu navegador.

## 2. Uso rápido

### 🌐 Modo web (recomendado para empezar)

```bash
npm start          # o sirve la carpeta como quieras: npx serve .
```

Abre `http://localhost:3000` y usa las 8 pestañas. Todo se genera/descarga en tu ordenador; nada sale de tu navegador.

### 💻 Modo terminal

```bash
node scripts/scaffold.js landing mi-proyecto
node scripts/audit.js mi-proyecto --out informe
node scripts/optimize-images.js assets/img dist/img
node scripts/component.js TarjetaProducto
node scripts/md-to-html.js contenido dist
node scripts/monitor.js sites/sites.json
node scripts/report.js informe/informe.json informe-cliente.html
node scripts/ai-ready.js mi-proyecto --url=https://tu-web.com --inject --speculation
node scripts/link-check.js mi-proyecto --strict
node scripts/seo-files.js mi-proyecto --url=https://tu-web.com
```

---

## 3. Los 11 módulos, uno a uno

### 1️⃣ Generador de proyectos — `scripts/scaffold.js`

Crea la estructura completa de un proyecto nuevo.

```bash
node scripts/scaffold.js <landing|portafolio|tienda|blog> <nombre>
node scripts/scaffold.js tienda mi-tienda-del-futuro
```

Genera `mi-tienda-del-futuro/` con `index.html`, `css/styles.css`, `js/app.js`, `README.md` y `.gitignore`. En la web además puedes elegir el **color neón** y **descargar todo en .zip**.

### 2️⃣ Auditor de calidad — `scripts/audit.js`

Revisión heurística de una carpeta de HTML: título, meta description, `lang`, viewport, imágenes con `alt`, un único `<h1>`, enlaces vacíos, estructura semántica, favicon… Puntuación y lista de mejoras.

```bash
node scripts/audit.js mi-proyecto --out informe
# → informe/informe.json + informe/informe.html
```

En la web: pestaña **2 · Auditor** → pega HTML o sube un `.html` → *Ejecutar auditoría* → descarga el informe JSON/HTML.

> ⚠️ Limitación conocida: son comprobaciones básicas. No sustituyen a Lighthouse ni a una auditoría completa de accesibilidad.

### 3️⃣ Optimizador de imágenes — `scripts/optimize-images.js`

Coloca las originales en `assets/img/` y ejecuta:

```bash
npm install   # instala sharp (solo la primera vez)
node scripts/optimize-images.js assets/img dist/img
```

Redimensiona a máx. 1600 px y convierte a WebP (calidad 80), mostrando el ahorro en KB. La versión web permite elegir ancho, calidad y formato (WebP/JPEG/PNG) y descargar cada imagen.

### 4️⃣ Pipeline de despliegue — `.github/workflows/deploy.yml`

GitHub Actions en cada PR y push a `main`: instala Node, audita, optimiza imágenes y publica en **GitHub Pages**.

1. El workflow ya está en `.github/workflows/deploy.yml` en la raíz de este repo; cópialo a cualquier otro proyecto que quieras desplegar.
2. En GitHub: **Settings → Pages → Source → GitHub Actions**.
3. Haz push a `main` y mira la pestaña **Actions** 🚀.

En la web (pestaña **4**) puedes generar el YAML con tu repo/rama y **simular** el despliegue paso a paso.

> ⏳ Estado: pendiente de validar en GitHub (requiere activar Pages como se indica arriba).

### 5️⃣ Generador de componentes — `scripts/component.js`

```bash
node scripts/component.js TarjetaProducto
# → components/TarjetaProducto/TarjetaProducto.html + tarjeta-producto.css + TarjetaProducto.js
```

El nombre debe ser **PascalCase** (sin espacios). En la web hay vista previa en vivo y 5 tipos: tarjeta, botón, hero, formulario y navbar.

### 6️⃣ Gestor de contenido — `scripts/md-to-html.js`

Escribe en Markdown (encabezados, **negrita**, *cursiva*, listas, citas, enlaces, código, imágenes) y obtén páginas HTML con el estilo Urukais KLick.

```bash
mkdir contenido   # pon tus .md dentro
node scripts/md-to-html.js contenido dist
```

### 7️⃣ Monitor de sitios — `scripts/monitor.js`

> 📧 **Correo del monitor, explicado:** si defines `MONITOR_EMAIL` (en `.env`), el aviso se **anota siempre** en `alertas-email.log`. Además, solo si tu equipo tiene un MTA instalado (`sendmail` o `mail`), se intenta enviar el correo de verdad. En la mayoría de PCs locales **no hay MTA configurado**, así que no esperes un correo externo: tu registro fiable es `alertas-email.log` (y los webhooks de Slack/genérico, que sí salen por red).

Vigila tus webs definidas en `sites/sites.json`:

```bash
SLACK_WEBHOOK_URL="https://hooks.slack.com/services/..." node scripts/monitor.js sites/sites.json
```

Comprueba estado HTTP y tiempo de respuesta, y avisa por Slack si algo cae.

> ⚠️ Limitaciones: las alertas por correo están **pendientes**. La versión web puede chocar con CORS de algunos sitios (mostrará «Sin acceso CORS»); para vigilancia 24/7 usa la versión Node (p. ej. con un cron o GitHub Actions programado).

### 8️⃣ Informes para clientes — `scripts/report.js`

Convierte el JSON del auditor en un informe HTML profesional para el cliente:

```bash
node scripts/audit.js mi-proyecto --out informe
node scripts/report.js informe/informe.json informe-cliente.html
```

En la web (pestaña **8**) rellenas cliente, proyecto y puntuaciones con deslizadores, y descargas/imprimes el informe.

---

### 9️⃣ IA Ready + Velocidad Instantánea — `scripts/ai-ready.js`

Prepara la web para buscadores y agentes IA: genera un `llms.txt` curado (coherente con tu `robots.txt`, sin rutas sensibles) y datos estructurados Schema.org **sin inventar ningún dato** (WebSite/Organization en portada, BlogPosting en artículos, Product/Offer con precio real en tiendas), e inyecta Speculation Rules seguras (prefetch por defecto; prerender solo en la navegación principal):

```bash
node scripts/ai-ready.js mi-proyecto --url=https://tu-web.com --inject --speculation
```

En la web (pestaña **9**) rellenas nombre, URL y páginas, y descargas los archivos generados.

---

### 🔟 Verificador de enlaces y seguridad básica — `scripts/link-check.js`

Red de seguridad pre-publicación: comprueba que los enlaces internos y activos (imágenes, CSS, JS) existan, que las anclas `#id` tengan destino, y avisa de `target="_blank"` sin `rel="noopener"`, esquemas `javascript:`/`data:`, recursos externos sin HTTPS o sin SRI (`integrity`), rutas absolutas dependientes de la base (GitHub Pages) y archivos sensibles (`.env`, claves, backups, logs) en la carpeta a publicar:

```bash
node scripts/link-check.js mi-proyecto --out enlaces --strict
node scripts/link-check.js mi-proyecto --external --base=/mi-proyecto
```

`--strict` también falla con avisos; `--external` comprueba las URLs externas con timeout (un 403 antibots es aviso cauteloso, no fallo). En la web (pestaña **10**) pegas el HTML y tu lista de archivos.

---

### 🗺️ Sitemap y robots.txt — `scripts/seo-files.js`

La capa de descubrimiento para buscadores clásicos, alineada con el `llms.txt` del módulo 9: genera `sitemap.xml` con las URLs reales de tu sitio (normalizadas —raíz `/`, subcarpetas `/dir/`, páginas `/ruta.html`— con `<lastmod>` de la fecha real de cada archivo) y un `robots.txt` con `Allow: /` general, `Disallow:` en las rutas sensibles y la línea `Sitemap:` al final. Excluye `404.html`, informes y rutas utilitarias; la URL canónica se infiere de `structured-data.json` o `llms.txt` si no pasas `--url`:

```bash
node scripts/seo-files.js mi-proyecto --url=https://tu-web.com
node scripts/seo-files.js mi-proyecto --dry-run --exclude=borradores
```

En la web (pestaña **11**) pegas tu URL y la lista de páginas.

---

### 📦 Paquete de entrega — `scripts/bundle.js`

El «KLick» final: encadena las puertas de publicación y empaqueta el resultado en un ZIP listo para entregar (sin dependencias: ZIP STORE propio). Orden: **auditoría** (puerta: ≥ `--fail-under=50`) → **enlaces `--strict`** (puerta: 0 rotos y 0 avisos) → **IA Ready** (`llms.txt` + `structured-data.json`) → **sitemap/robots** → **informe de cliente** (cruzado con el monitor si hay historial) → **ZIP** con `bundle-report.json`. Nunca incluye `node_modules/`, `.git/` ni archivos sensibles (`.env`, claves, logs, backups): los excluye y los lista. `--force` empaqueta aunque una puerta esté en rojo; `--skip=audit,links,ai,seo,report` salta pasos; `--dry-run` solo evalúa las puertas y muestra el plan:

```bash
node scripts/bundle.js mi-proyecto --url=https://tu-web.com
node scripts/bundle.js mi-proyecto --dry-run          # puertas sin escribir nada
node scripts/bundle.js mi-proyecto --force --out=entrega.zip
```

En la web (pestaña **12**) cargas los archivos de tu proyecto, ves el estado de cada puerta y descargas el paquete al momento.

---

### 📊 Comparativa y frescura — `scripts/audit-diff.js`

Para revisiones periódicas: compara dos informes del auditor (el actual y el anterior) y detecta artefactos que han quedado viejos tras los últimos cambios. Muestra la variación de puntuación y por categoría, las incidencias **resueltas / nuevas / persistentes** (identidad: página + categoría + mensaje normalizado), la **frescura** de informes, `sitemap.xml`, `llms.txt`, etc. frente al archivo del proyecto más reciente, y un **resumen para el cliente** en lenguaje de negocio:

```bash
node scripts/audit.js mi-proyecto --out informe-hoy
node scripts/audit-diff.js informe-hoy.json informe-ayer.json --carpeta mi-proyecto --out comparativa
# Y en el informe del cliente, la sección de evolución (pasa la auditoría anterior):
node scripts/report.js informe-hoy.json informe-cliente.html informe-ayer.json
```

En la web (pestaña **13**) pegas ambos JSON y, si quieres, cargas los archivos del proyecto para ver la frescura.

---

## 4. 🎨 Diseño anime-futurista: cómo personalizarlo

Todo el estilo vive en **`css/styles.css`** con variables CSS. Cambia estos valores y toda la web se transforma:

```css
:root{
  --bg:#07051a;        /* fondo espacial */
  --cyan:#22d3ee;      /* neón principal */
  --pink:#f471b5;      /* neón secundario */
  --violet:#a78bfa;    /* acentos */
}
```

- **Fuentes:** Orbitron (títulos), Rajdhani (texto) y JetBrains Mono (código) vía Google Fonts en `index.html`.
- **Imágenes del futuro:** están en `assets/img/` (`hero-anime-futuro.jpg`, `ciudad-futura.jpg`, `robot-asistente.jpg`). Sustitúyelas por las tuyas manteniendo el nombre, o cambia los `src` en `index.html`.
- **Efectos:** fondo de estrellas + rejilla neón (`.stars`, `.grid-bg`), paneles de cristal (`.glass`), tarjetas con glow (`.card`) y HUDs flotantes sobre la imagen principal (`.hud`).

## 5. Flujo completo recomendado (el «KLick» entero)

```bash
# 1. Crear
node scripts/scaffold.js landing mi-proyecto
# 2. Revisar
node scripts/audit.js mi-proyecto --out informe
# 3. Optimizar (con tus imágenes en assets/img/)
node scripts/optimize-images.js assets/img dist/img
# 4. Preparar para IA (llms.txt + JSON-LD + navegación instantánea)
node scripts/ai-ready.js mi-proyecto --url=https://tu-web.com --inject --speculation
# 5. Verificar enlaces y seguridad antes de publicar
node scripts/link-check.js mi-proyecto --strict
# 6. Descubrimiento (sitemap.xml + robots.txt)
node scripts/seo-files.js mi-proyecto --url=https://tu-web.com
# 7. Desplegar: push a main con el deploy.yml en .github/workflows/
git add . && git commit -m "🚀 Mi web del futuro" && git push
# 8. Vigilar
node scripts/monitor.js sites/sites.json
# 9. Informar al cliente
node scripts/report.js informe/informe.json informe-cliente.html
# 10. O todo junto: cadena con puertas + ZIP de entrega
node scripts/bundle.js mi-proyecto --url=https://tu-web.com
# 11. En revisiones periódicas: comparar con la auditoría anterior
node scripts/audit-diff.js informe.json informe-anterior.json --carpeta mi-proyecto
```

## 7. 📡 Novedades 2026 (investigación aplicada)

- **Core Web Vitals:** LCP ≤ 2,5s, INP ≤ 200ms, CLS ≤ 0,1 — el auditor web y `scripts/audit.js` los vigilan por categoría.
- **Imágenes:** AVIF como formato principal (≈95% de navegadores en 2026) y WebP de respaldo; variantes responsive y `width/height` siempre (protege el CLS). Lazy solo bajo el fold; el hero con `fetchpriority="high"`.
- **Presupuesto JS:** <200KB comprimidos — las webs ligeras aprueban las CWV el 87% de las veces.
- **Pipeline:** `concurrency` con `cancel-in-progress: false` y página `404.html` en el despliegue a GitHub Pages; monitor opcional con cron horario.

## 8. ✅ Mejoras de la revisión 9/10 (aplicadas)

- **Chequeo de entorno** (`scripts/lib/check-env.js`): Node ≥18 en todos los scripts; `sharp` en el optimizador; aviso de `gh` si falta.
- **`.env` centralizado** (`scripts/lib/load-env.js` + `.env.example`): Slack, webhook genérico y correo del monitor sin exportar variables a mano.
- **Scaffold:** `--docker` (Dockerfile + nginx), `--git` (git init) y `--dry-run` (vista previa sin escribir). **Componentes:** tipo por argumento (tarjeta, modal, sección, faq…) y `--dry-run`.
- **Auditor:** salida legible en `.md` **y** `.html`, bloqueo `--fail-under=N` para pipelines, y modo `--lighthouse` de orientación a auditoría profunda externa (PageSpeed Insights en la web).
- **Optimizador:** `--quality`, `--widths` y `--formats` (AVIF/WebP/JPEG/PNG).
- **Pipeline:** auditoría con umbral + optimización como validación antes de publicar; validado en PR real (jobs en verde).
- **Markdown:** front matter (title, date, summary, tags) e **índice automático** `index.html`.
- **Monitor:** código HTTP e historial de caídas, webhook genérico, correo (`sendmail`/`mail` si existe; si no, `alertas-email.log`) y modo `--watch` continuo además del puntual.
- **Informes:** cruzan auditoría + monitor (uptime e incidencias) con estado general y recomendaciones en lenguaje de cliente.
- **Contenido web:** sin promesas ambiguas — el «24/7» es el cron de GitHub Actions, el módulo 4 se presenta como *Listo para configurar* y KLICK-BOT sugiere el siguiente paso en cada módulo.

## 6. Limitaciones conocidas

- **Auditor:** heurísticas básicas; no sustituye a Lighthouse ni a una auditoría completa de accesibilidad.
- **Verificador de enlaces:** reglas estáticas pre-publicación; no es un escáner de penetración ni revisa cabeceras del servidor. Los enlaces externos solo se comprueban con `--external`.
- **Sitemap/robots:** se generan desde los HTML reales y la URL canónica indicada; si tu servidor usa URLs limpias sin `.html`, ajusta las `<loc>` tras generar.
- **Optimizador (terminal):** requiere `npm install` antes de ejecutarse (paquete `sharp`).
- **Monitor:** las alertas Slack requieren `SLACK_WEBHOOK_URL`; las de correo están pendientes.
- **Pipeline:** GitHub Pages requiere activar *Settings → Pages → Source → GitHub Actions* (ya activado en este repo).

---

⚡ **Urukais KLick** · Manuel Casimiro Carrasco · 2026
