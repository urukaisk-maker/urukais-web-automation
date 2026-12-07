# ⚡ Urukais KLick

![Urukais KLick — desarrolladora anime en un espacio de trabajo holográfico del futuro](assets/img/hero-anime-futuro.jpg)

> **Tu nave de desarrollo web a la velocidad de un KLick** 🚀

Herramientas de automatización para el desarrollo web profesional: desde crear un proyecto hasta revisarlo, optimizarlo, desplegarlo, verificar sus enlaces y su disponibilidad, e informar a clientes, con menos trabajo repetitivo.

> Proyecto creado por **Manuel Casimiro Carrasco** ([@urukaisk-maker](https://github.com/urukaisk-maker)).

## 📸 Galería

| | |
|---|---|
| ![Ciudad futurista anime de noche con neones](assets/img/ciudad-futura.jpg) | ![Panel holográfico de métricas Core Web Vitals](assets/img/panel-cwv.jpg) |
| *Neo-Barcelona 2080: bienvenido a la nave* | *Panel de control CWV 2026: LCP · INP · CLS* |

![Robot asistente KLICK-BOT con paneles holográficos](assets/img/robot-asistente.jpg)

*KLICK-BOT, el asistente de la nave: te sugiere el siguiente paso en cada módulo.*

![Cohete anime despegando desde una plataforma holográfica con paneles en verde](assets/img/despliegue-cohete.jpg)

*Despliegue real: auditoría en verde → push a `main` → GitHub Pages.*

## Requisitos

- Node.js 18 o superior.
- npm (incluido con Node.js).
- Git y, opcionalmente, GitHub CLI (`gh`).

## Instalación

```bash
git clone https://github.com/urukaisk-maker/urukais-web-automation.git
cd urukais-web-automation
npm install
```

`npm install` es obligatorio para el optimizador de imágenes, que usa `sharp`.

## Módulos

| # | Módulo | Comando | Archivo | Estado |
|---|--------|---------|---------|--------|
| 1 | Generador de proyectos | `node scripts/scaffold.js <landing\|portafolio\|tienda\|blog> <nombre>` | `scripts/scaffold.js` | Probado |
| 2 | Auditor de calidad | `node scripts/audit.js <carpeta> --out informe` | `scripts/audit.js` | Probado |
| 3 | Optimizador de imágenes | `node scripts/optimize-images.js <entrada> <salida>` | `scripts/optimize-images.js` | Probado |
| 4 | Pipeline de despliegue | GitHub Actions en cada PR y push a `main` | `.github/workflows/deploy.yml` | Activo (Pages + Cron) |
| 5 | Generador de componentes | `node scripts/component.js <NombrePascal>` | `scripts/component.js` | Probado |
| 6 | Gestor de contenido | `node scripts/md-to-html.js <carpeta-md> <salida>` | `scripts/md-to-html.js` | Probado |
| 7 | Monitor de sitios | `node scripts/monitor.js sites/sites.json` | `scripts/monitor.js` | Probado |
| 8 | Informes para clientes | `node scripts/report.js informe.json informe-cliente.html` | `scripts/report.js` | Probado |
| 9 | IA Ready + Velocidad Instantánea | `node scripts/ai-ready.js <carpeta> --inject --speculation` | `scripts/ai-ready.js` | Probado |
| 10 | Verificador de enlaces y seguridad básica | `node scripts/link-check.js <carpeta> [--strict] [--external]` | `scripts/link-check.js` | Probado |
| 11 | Sitemap y robots.txt | `node scripts/seo-files.js <carpeta> --url=https://tu-web.com` | `scripts/seo-files.js` | Probado |
| 12 | Paquete de entrega | `node scripts/bundle.js <carpeta> --url=https://tu-web.com` | `scripts/bundle.js` | Probado |
| 13 | Comparativa y frescura | `node scripts/audit-diff.js nuevo.json anterior.json --carpeta <proyecto>` | `scripts/audit-diff.js` | Probado |

## 📡 Investigación 2026 aplicada

![Panel holográfico de analítica web futurista](assets/img/panel-cwv.jpg)

Tras investigar el estado del rendimiento web en 2026, los módulos se alinean con las **Core Web Vitals** (LCP ≤ 2,5s · INP ≤ 200ms · CLS ≤ 0,1):

- **Auditor v2026:** categorías accesibilidad/rendimiento/seo/buenas-prácticas con checks de CLS (width/height), formatos AVIF/WebP, lazy bajo el fold (nunca en el hero), scripts bloqueantes, canonical/Open Graph, `rel="noopener"` e IDs duplicados.
- **Optimizador:** AVIF principal + WebP de respaldo en 480/800/1200px, con `optimization-report.json` de pesos por variante.
- **Scaffold:** genera también `.github/workflows/deploy.yml` (con `concurrency: cancel-in-progress: false`), `404.html` y `manifest.webmanifest`, más checklist CWV en su README.
- **Pipeline web:** selector de versión de Node, pasos opcionales de auditoría/optimización y monitor programado con cron horario (GitHub Actions).
- **Monitor:** historial persistente (`monitor-history.json`) y cálculo de **uptime** por sitio.
- **Informes:** recomendaciones automáticas según los hallazgos (CLS/LCP/INP, accesibilidad, SEO).

## 🌐 Modo web (anime-futurista)

La portada `index.html` es una app web con los 10 módulos funcionando en el navegador (sin subir datos a ningún servidor):

![Ciudad futurista anime: la web de Urukais KLick en el navegador](assets/img/ciudad-futura.jpg)

```bash
# Arrancar la web (http://localhost:3000):
npm start

# O sin descargar nada:
python3 -m http.server 3000 --bind 0.0.0.0
```

Guía completa paso a paso: [`INSTRUCCIONES.md`](INSTRUCCIONES.md) · 🐧 Garuda Linux: [`DESPLIEGUE-GARUDA.md`](DESPLIEGUE-GARUDA.md)

## Uso rápido

Crear un proyecto nuevo:

```bash
node scripts/scaffold.js landing mi-proyecto
```

Auditar un sitio:

```bash
node scripts/audit.js mi-proyecto --out informe
```

Optimizar imágenes (coloca las originales en `assets/img/`):

```bash
node scripts/optimize-images.js assets/img dist/img
```

Crear un componente:

```bash
node scripts/component.js TarjetaProducto
```

Preparar la web para buscadores/IA y comprobar enlaces y seguridad antes de publicar:

```bash
node scripts/ai-ready.js mi-proyecto --url=https://tu-web.com --inject --speculation
node scripts/link-check.js mi-proyecto --strict
node scripts/seo-files.js mi-proyecto --url=https://tu-web.com
```

Convertir Markdown a HTML e informar a un cliente:

```bash
node scripts/md-to-html.js contenido dist
node scripts/report.js informe.json informe-cliente.html
```

## ⚙️ Configuración (.env) y opciones útiles

Copia `.env.example` a `.env` y rellena `SLACK_WEBHOOK_URL`, `WEBHOOK_URL` (webhook genérico) o `MONITOR_EMAIL`. Los scripts cargan `.env` solos; la terminal tiene prioridad.

```bash
node scripts/scaffold.js landing mi-proyecto --dry-run   # ver qué se crearía
node scripts/scaffold.js landing mi-proyecto --docker --git
node scripts/component.js MiModal modal --dry-run
node scripts/audit.js mi-proyecto --out informe --fail-under=80 --lighthouse
node scripts/optimize-images.js assets/img dist/img --quality=80 --widths=480,800,1200 --formats=avif,webp
node scripts/monitor.js sites/sites.json --watch=60      # continuo (sin --watch: puntual)
node scripts/report.js informe.json informe-cliente.html monitor-history.json
node scripts/ai-ready.js mi-proyecto --url=https://tu-web.com --inject --speculation
node scripts/link-check.js mi-proyecto --out enlaces --strict   # --external: también URLs externas · --base=/subcarpeta: GitHub Pages
node scripts/seo-files.js mi-proyecto --url=https://tu-web.com --dry-run   # --exclude=extra1,extra2 · --out <dir>
node scripts/bundle.js mi-proyecto --url=https://tu-web.com   # cadena completa → ZIP listo para entregar
node scripts/audit-diff.js informe.json informe-anterior.json --carpeta mi-proyecto   # evolución + frescura
```

## 🧪 Pruebas

Batería completa sin dependencias extra (crea sus propias muestras, servidores locales y archivos temporales):

```bash
npm install
npm test
```

Cubre: scaffold (4 tipos, `--dry-run`, `--docker`, `--git`, `--ai-ready` naciendo con auditoría 100/100), componentes, auditor (muestras con fallos CWV/accesibilidad, página limpia 100/100, `--fail-under`, `--lighthouse`, exención SEO en 404), optimizador (variantes e informe de pesos), Markdown (front matter e índice), monitor (200/500/caído, webhook y correo simulado), informes cruzados (también sin historial de monitor), IA Ready (`llms.txt` curado, JSON-LD por página sin inventar datos, Speculation segura) y verificador de enlaces (rotos, anclas, seguridad/SRI/sensibles, `--strict`, `--external` con servidor local y `--base`), sitemap/robots (URLs normalizadas, `lastmod` real, exclusiones, inferencia de URL) paquete de entrega (cadena con puertas, ZIP sin sensibles, `--force`/`--skip`/`--dry-run`) y comparativa/frescura (resueltas/nuevas/persistentes, artefactos viejos, sección Evolución en el informe). Total: **149 comprobaciones**.

## 🚀 Despliegue (GitHub Pages + cron)

![Cohete de despliegue anime con checkmarks en verde](assets/img/despliegue-cohete.jpg)

El ciclo completo ya está montado y validado en la *pull request* (jobs `calidad` y `vista-previa` en verde ✅):

1. **Fusiona la PR** de tu rama `urukais-klick-anime-futurista` → `main`: `gh pr merge <nº> --merge`
2. **GitHub Pages** ya está activado como *workflow* en este repo: al fusionar, el job `publicar` despliega solo en https://urukaisk-maker.github.io/urukais-web-automation/
3. **Monitor programado:** el workflow [`monitor.yml`](.github/workflows/monitor.yml) comprueba los sitios cada hora (cron) — prueba inmediata en *Actions → Monitor horario → Run workflow*
4. **Secretos opcionales:** `SLACK_WEBHOOK_URL`, `WEBHOOK_URL`, `MONITOR_EMAIL` en *Settings → Secrets and variables → Actions*

> Notas de versión y lista de verificación tras fusionar: [`CHANGELOG.md`](CHANGELOG.md)

## Limitaciones conocidas

- **Auditor:** las comprobaciones son heurísticas y básicas. No sustituyen a Lighthouse ni a una auditoría completa de accesibilidad.
- **Optimizador:** requiere `npm install` antes de ejecutarse.
- **Monitor:** alertas por Slack (`SLACK_WEBHOOK_URL`), webhook genérico (`WEBHOOK_URL`) o correo (`MONITOR_EMAIL`, vía `sendmail`/`mail` si están instalados; si no, quedan en `alertas-email.log`). El uptime 24/7 real lo da el cron de GitHub Actions, no la pestaña del navegador.
- **Verificador de enlaces:** reglas estáticas pre-publicación (rutas, anclas y seguridad básica); no sustituye un escáner de penetración ni revisa cabeceras del servidor. Los enlaces externos solo se comprueban con `--external` (timeout y cautela ante antibots).
- **Pipeline:** la publicación en GitHub Pages requiere activar *Settings → Pages → Source → GitHub Actions* (ya activado en este repo). El workflow `monitor.yml` comprueba los sitios cada hora vía cron; prueba inmediata en *Actions → Monitor horario → Run workflow*.
- **Verificación tras fusionar a `main`:** job `publicar` en verde, URL pública de Pages accesible y primera ejecución del cron (ver `CHANGELOG.md`).

---

⚡ **Urukais KLick** · Manuel Casimiro Carrasco · 2026 · Hecho en Garuda Linux 🐧
