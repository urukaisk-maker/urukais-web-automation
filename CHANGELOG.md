# 📝 Notas de versión — Urukais KLick

## 🚀 v1.5.3 — Hotfix: los paneles 10–13 vuelven a verse

- **Causa raíz:** a `panel-ai` le faltaba su `</section>` de cierre, así que los paneles de Enlaces, SEO, Paquete y Comparativa quedaron **anidados dentro** de él e invisibles aunque se activaran. Añadido el cierre que faltaba: los 14 paneles son hermanos al mismo nivel (verificado por parser y por clic en navegador simulado: 14/14).
- **Test de regresión:** la batería comprueba que `panel-ai` se cierra antes de `panel-links` y que hay exactamente 14 paneles.
- **Endurecimiento menor:** `window.matchMedia?.(...)` con encadenamiento opcional.


## 🚀 v1.5.2 — Hotfix: barra de pestañas siempre alcanzable

- **Últimas pestañas visibles:** la barra de módulos pasa a una sola fila deslizable con scrollbar visible y `min-width:0` (antes podía desbordar y cortar los últimos botones en ventanas estrechas). En móvil, el menú hamburguesa abierto ahora tiene alto máximo con scroll interno, para que ningún módulo quede bajo el pliegue.


## 🚀 v1.5.1 — Hotfix: assets versionados anti-caché

- **Caché mixta resuelta:** `index.html` referencia `css/styles.css?v=1.5.1` y `js/app.js?v=1.5.1`. Sin esto, el navegador podía servir el HTML nuevo con el JS/CSS viejos en caché (la pestaña 13 se veía pero no respondía). Al cambiar la versión en cada release, el navegador siempre descarga el conjunto coherente. *Recordatorio de mantenimiento: subir el `?v=` en cada release.*


## 🚀 v1.5.0 — Módulo 13: Comparativa y frescura entre auditorías (en preparación)

- **Nuevo módulo 13** (`scripts/audit-diff.js` + pestaña web «13 · Comparar»): compara dos informes del auditor —variación de puntuación y por categoría, incidencias resueltas/nuevas/persistentes— y añade **frescura de artefactos** (informes, `sitemap.xml`, `llms.txt`, `structured-data.json`, `informe-cliente.html`…) frente al archivo del proyecto más reciente, con aviso si un artefacto se quedó viejo tras los últimos cambios. Incluye **resumen para el cliente** en lenguaje de negocio, sin promesas de rankings. Opciones: `--carpeta`, `--out`, `--json`, `--dias`.
- **Integrado en el informe de cliente (módulo 8):** `node scripts/report.js nuevo.json salida.html anterior.json` añade la sección «📈 Evolución desde la auditoría anterior» (antes → ahora por categoría y conteo de resueltas/nuevas/persistentes).
- **Sin solapamientos:** reutiliza los JSON del auditor (módulo 2) y no duplica motores; el smoke check post-despliegue y el inspector de activos huérfanos quedan como utilidades futuras cuando un caso real los pida.


## 🚀 v1.4.0 — Módulo 12: Paquete de entrega (en preparación)

- **Nuevo módulo 12** (`scripts/bundle.js` + pestaña web «12 · Paquete»): cadena pre-publicación completa en un solo comando — auditoría (puerta `--fail-under=50`) → enlaces `--strict` (puerta: 0 rotos/avisos) → IA Ready → sitemap/robots → informe de cliente → ZIP de entrega con `bundle-report.json`. ZIP STORE propio, sin dependencias.
- **Seguridad por diseño:** el paquete nunca incluye `node_modules/`, `.git/` ni archivos sensibles (`.env`, claves, logs, backups); los excluye y los lista en el resumen y en el informe del paquete.
- **Opciones:** `--force` (empaquetar pese a puertas en rojo), `--skip=audit,links,ai,seo,report`, `--dry-run` (solo puertas y plan), `--out` (con `=` o espacio) y `--url` para el sitemap.
- **Web:** cargas los archivos del proyecto, ves el estado de cada puerta en vivo y descargas el ZIP (con sitemap/robots si indicas la URL).
- **Corrección en scaffold:** el canonical de la plantilla pasa de `/` a `index.html` (ruta relativa), para que un proyecto recién creado supere la puerta estricta de enlaces y funcione en hosting de subcarpeta (GitHub Pages).

## 🚀 v1.3.0 — Módulo 11: Sitemap y robots.txt (en preparación)

- **Nuevo módulo 11** (`scripts/seo-files.js` + pestaña web «11 · SEO»): genera `sitemap.xml` (URLs reales normalizadas —raíz `/`, subcarpetas `/dir/`, páginas `/ruta.html`— con `<lastmod>` de la fecha real de cada archivo) y `robots.txt` (`Allow: /` general + `Disallow:` en rutas sensibles + línea `Sitemap:`), en sintonía con el `llms.txt` del módulo 9. Excluye `404.html`, informes y rutas utilitarias/sensibles; la URL canónica se infiere de `structured-data.json`/`llms.txt` si no se pasa `--url`. Opciones: `--dry-run`, `--out <dir>` y `--exclude=<lista>`.
- **Sin solapamientos:** el contenido para IA sigue en el módulo 9, la verificación de enlaces en el 10; este módulo cubre solo descubrimiento clásico (sitemap/robots).


## 🚀 v1.2.0 — Módulo 10: Verificador de enlaces (en preparación)

- **Nuevo módulo 10** (`scripts/link-check.js` + pestaña web «10 · Enlaces»): verificador de integridad de rutas/enlaces e higiene básica de seguridad. Detecta destinos internos inexistentes (páginas, imágenes, CSS, JS, `action`), anclas `#id` sin destino, rutas absolutas dependientes de la base (`--base=/subcarpeta` en GitHub Pages), esquemas peligrosos (`javascript:`/`data:`), `target="_blank"` sin `rel="noopener"`, recursos externos sin HTTPS y scripts/estilos externos sin SRI (`integrity`). Escaneo de archivos sensibles (`.env`, claves, `.bak`, logs, `node_modules`/`.git`) antes de publicar. Opciones: `--out` (JSON/MD/HTML), `--json`, `--strict` (falla también con avisos), `--external` (comprobación externa con timeout y cautela ante antibots) y `--dry-run`. Versión web para pegar HTML y comprobar al instante.
- **Sin solapamientos:** rendimiento/CWV/accesibilidad siguen en el auditor (módulo 2), imágenes en el 3, informes en el 8 e IA/Speculation en el 9. Este módulo no es un escáner de penetración: son reglas estáticas rápidas pre-publicación.

## 🚀 v1.1.0 — 2026-12-06 — Módulo 9 IA Ready publicado

- **Nuevo módulo 9** (`scripts/ai-ready.js` + pestaña web «9 · IA Ready»): `llms.txt` curado y coherente con `robots.txt` (excluye 404/login/carrito/api), datos estructurados Schema.org por tipo de página (WebSite/Organization en portada, BlogPosting en artículos, Product/Offer con precio real en tiendas) **sin inventar ningún dato**, y Speculation Rules seguras (prefetch por defecto con exclusiones obligatorias; prerender solo en la navegación principal).
- **Scaffold `--ai-ready`:** los proyectos nuevos nacen con `llms.txt`, `structured-data.json` y el marcado inyectado.
- **Auditor:** detecta `llms.txt` ausente o casi vacío, JSON-LD mal formado y Speculation sin exclusiones.
- **Informes para clientes:** sección «Visibilidad inteligente y velocidad de navegación» en lenguaje de negocio (guía para IA, etiquetas para Google, navegación instantánea), sin prometer rankings.
- **GitHub Pages activo:** el pipeline `Calidad y despliegue` publica la web en cada merge a `main` (jobs `calidad` + `publicar` en verde).
- **Monitor horario activo:** `monitor.yml` con cron cada hora; primera ejecución manual completada con éxito.
- **Seguridad:** `sharp` actualizado a ^0.35.6 (corrige CVE de libvips/libheif; `npm audit` en 0).
- **Calidad:** batería `npm test` con 97 comprobaciones (incluye schema por página y caso real multi-página).

## v0.2.0 — Nave anime-futurista completa (en la rama `urukais-klick-anime-futurista`)

### 🌐 Web
- Portada anime-futurista con los 8 módulos funcionando en el navegador (sin servidor).
- Menú móvil deslizable (scroll horizontal, botones de 44px).
- KLICK-BOT que reacciona a cada módulo y sugiere el siguiente paso.
- Sección «Investigación 2026» (Core Web Vitals) y FAQ.

### 🧩 Módulos
- **Scaffold:** genera `404.html`, `manifest.webmanifest` y workflow de despliegue; opciones `--docker`, `--git` y `--dry-run`.
- **Auditor v2026:** categorías accesibilidad/rendimiento/seo/buenas-prácticas; checks CWV (CLS/LCP/INP) y accesibilidad completos; salidas JSON + Markdown + HTML; `--fail-under` para pipelines; modo `--lighthouse` de orientación.
- **Optimizador:** variantes AVIF/WebP 480/800/1200, `--quality/--widths/--formats` e `optimization-report.json`.
- **Componentes:** tipos tarjeta, botón, hero, formulario, navbar, FAQ, modal y sección; `--dry-run`.
- **Contenido:** front matter (title/date/summary/tags), tablas, tareas e índice automático.
- **Monitor:** códigos HTTP, historial de caídas, uptime, webhook genérico, correo con respaldo en `alertas-email.log`, modo `--watch` y carga de `.env`.
- **Informes:** cruzan auditoría + monitor (estado general, uptime, incidencias) con recomendaciones automáticas.

### 🚀 Pipeline
- `deploy.yml` con bloqueo por puntuación (`--fail-under=50`), validación de imágenes, `concurrency` sin cancelar despliegues y publicación en GitHub Pages (permisos `pages: write` + `id-token: write`).
- `monitor.yml` programado cada hora (cron) con artefacto de historial.

### 🧪 Calidad
- Batería de pruebas `npm test`: 79 comprobaciones (scaffold, componentes, auditor CWV/a11y, optimizador, Markdown, monitor con servidores locales, informes, pipeline y coherencia web↔CLI).
- Chequeo de entorno compartido (`scripts/lib/check-env.js`) y configuración `.env` (`scripts/lib/load-env.js`).

## ✅ Verificado en GitHub (2026-12-06)
- [x] Publicación en GitHub Pages (job `publicar` en verde y URL pública accesible)
- [x] Primera ejecución del cron `Monitor horario` (manual con *Run workflow*: success)
- [x] Batería `npm test` en verde también en Garuda Linux (97 ✔)
- [ ] Ajuste de reglas heurísticas del auditor con datos reales de Pages/CrUX

---
⚡ Urukais KLick · Manuel Casimiro Carrasco · 2026
