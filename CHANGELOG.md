# 📝 Notas de versión — Urukais KLick

## 🚧 v0.3.0 — Módulo 9 IA Ready (en preparación)

- **Nuevo módulo 9** (`scripts/ai-ready.js` + pestaña web): genera `llms.txt` y datos estructurados Schema.org (JSON-LD) para agentes IA, e inyecta Speculation Rules (precarga/prerender) para navegación casi instantánea.
- **Auditor:** nuevos checks de `llms.txt`, JSON-LD y Speculation Rules.
- **Informes:** presupuesto de peso con insignia 🌿 Web Ligera / Bajo Consumo.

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

## ⏳ Pendiente de verificación tras fusionar a `main`
- [ ] Publicación en GitHub Pages (job `publicar` en verde y URL pública accesible)
- [ ] Primera ejecución del cron `Monitor horario` (y prueba manual con *Run workflow*)
- [ ] Ajuste de reglas heurísticas del auditor con datos reales de Pages/CrUX

---
⚡ Urukais KLick · Manuel Casimiro Carrasco · 2026
