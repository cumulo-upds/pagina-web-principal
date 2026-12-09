# Trabajar en la web de Cúmulo

- Antes de editar la interfaz, lee [DESIGN.md](DESIGN.md) y mira la página actual. Corrige lo que motivó el cambio; no aproveches para rediseñar la portada.
- La web vive en `index.html`, `404.html`, `assets/` y `events.json`. Debe seguir funcionando sin instalar paquetes ni compilar. Reutiliza las clases y patrones que ya están en la página.
- Para actualizar un evento, revisa `events.json` primero. Si el mismo evento está en el respaldo de `assets/main.js` o en los metadatos de `index.html`, mantén las copias al día. Confirma la hora de Bolivia y el enlace de inscripción en Luma; no inventes datos que falten.
- Añade a la web solo contenido que pueda ser público. Un botón bloqueado por fecha no protege una descarga.
- Prueba los cambios visuales en móvil y escritorio, con teclado y, si hay animaciones, con movimiento reducido. La [guía de colaboración](README.md) explica cómo levantar la web y preparar un PR.
- Propón los cambios en un PR a `main`. No hagas push directo a esa rama ni despliegues sin aprobación.
