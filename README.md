# Cúmulo · Comunidad Cloud UPDS Cochabamba

`HECHO EN COCHA` · `WEB SIN BUILD` · `PRIMER PR BIENVENIDO`

> La nube también se construye desde Cochabamba.

Esta es la web de Cúmulo, la comunidad estudiantil de la UPDS Cochabamba que aprende cloud haciendo talleres, charlas y proyectos. Si encontraste un enlace roto camino a un taller o tuviste que hacer zoom para leer la hora en el celular, ya tienes un buen primer aporte.

## ¿Dónde meto mano?

| Si quieres cambiar… | Empieza aquí |
| --- | --- |
| El texto o el diseño de la portada | [`index.html`](index.html) |
| La página de error | [`404.html`](404.html) |
| La fecha, el lugar o la inscripción de un taller | [`events.json`](events.json) |
| Los enlaces de la comunidad o cómo funciona la vitrina | [`assets/main.js`](assets/main.js) |
| Logotipos, imágenes e iconos | [`assets/`](assets/) |
| Las cabeceras de Amplify Hosting | [`customHttp.yml`](customHttp.yml) |

Antes de tocar la portada, lee la [guía de diseño](DESIGN.md). Si trabajas con un agente, las [reglas del repo](AGENTS.md) le indican qué leer, qué conservar y qué comprobar.

## Prueba la web en tu compu

Desde la raíz de un clon limpio, levanta el servidor con Python 3:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abre [la portada local](http://127.0.0.1:8000/). No necesitas instalar paquetes, compilar ni tener cuenta en AWS. Usa el servidor solo en tu máquina: Python no aplica `.gitignore` y puede servir archivos locales que nunca subirías a GitHub.

## De una idea a un PR

1. Si es un cambio grande de diseño, navegación o infraestructura, coméntalo con la comunidad antes. Para corregir una fecha o un enlace, ve directo al cambio.
2. Crea una rama desde `main`, por ejemplo `eventos/actualizar-proximo-taller`. No hagas push directo a `main`.
3. Abre un pull request (PR) hacia `main`. Cuenta **qué cambió, por qué y cómo lo probaste**. Si cambia algo visual, agrega una captura; si es un bug, deja los pasos para verlo.
4. Pide una revisión antes de fusionar. No hace falta que sea tu PR número cien para participar: explica dónde te trabaste y deja que alguien más lo pruebe.

## Antes de pedir revisión

- **Un PR, una idea.** Un taller nuevo no necesita que reordenes toda la portada. Mantén la web estática; si algo se resuelve con HTML, CSS o JavaScript del navegador, no metas una dependencia por costumbre.
- **Pruébalo como quien llega por primera vez.** Revisa la página en móvil y escritorio y recorre los enlaces con `Tab`. Si tocaste una animación, prueba también con movimiento reducido.
- **Que nadie llegue a la hora equivocada.** Si editas un evento, verifica inicio, fin y lugar en hora de Bolivia (`-04:00`), y abre la inscripción real de Luma. Si también aparece en los datos de respaldo o en los metadatos de la portada, actualiza esas copias.
- **No subas lo que no pondrías en la portada.** Nada de credenciales, `.env`, volcados Repomix, materiales internos ni datos o fotos de personas sin permiso. Que el repo sea privado no convierte un archivo servido por la web en privado. Un botón bloqueado por fecha tampoco protege una descarga.
- **Usa IA si te ayuda, pero revisa el resultado tú.** Si no puedes explicar una línea del cambio, todavía no está lista para revisión. Lo mismo vale para el texto: mejor un dato útil que tres párrafos que podrían salir en cualquier web.

El destino de publicación es AWS Amplify Hosting desde GitHub. Puedes colaborar y probar tus cambios sin tocar AWS.
