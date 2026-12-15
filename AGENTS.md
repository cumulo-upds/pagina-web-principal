# Trabajar en la web de Cúmulo

- Antes de editar la interfaz, lee [DESIGN.md](DESIGN.md) y mira la página actual. Corrige lo que motivó el cambio; no aproveches para rediseñar la portada.
- La portada HTML debe seguir funcionando sin backend ni compilación en modo limitado. El build completo de Gen 3 usa Next.js y entrega `/admin` aparte. Reutiliza el renderizador y estilos de la portada para las vistas previas.
- Edita eventos y fichas en `/admin`, no en JSON ni en HTML. `events.json` y `assets/proyectos.json` son datos heredados, no una fuente activa. Confirma la hora de Bolivia y el enlace de Luma antes de publicar.
- Añade a la web solo contenido que pueda ser público. Un botón bloqueado por fecha no protege una descarga.
- Prueba los cambios visuales en móvil y escritorio, con teclado y, si hay animaciones, con movimiento reducido. Para el panel usa cuentas y datos ficticios; no uses producción para pruebas. Sigue la [guía de colaboración](README.md#de-una-idea-a-un-pr).
- Crea ramas de trabajo desde `develop` y abre los PR hacia `develop`. Solo el PR de promoción `develop` → `main` lleva código a producción. No hagas push directo a `develop` o `main`, ni abras PR, subas ramas o cambies Amplify sin aprobación explícita.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
