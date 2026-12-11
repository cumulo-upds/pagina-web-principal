---
name: Cúmulo
description: Web de la comunidad cloud de la UPDS Cochabamba.
colors:
  noche: "#141A2E"
  tinta: "#0E1226"
  niebla: "#F4F2FA"
  morado: "#9A5BFF"
  morado-d: "#6A35E8"
  lavanda: "#D9C7FF"
  celeste: "#19B8E8"
typography:
  body:
    fontFamily: "Noto Sans, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
rounded:
  tarjeta: "22px"
---

# Diseño de Cúmulo

## Overview

La portada empieza en el valle de Cochabamba, no en una consola de AWS. El cielo, el Cristo y los edificios sitúan a la comunidad antes de que el visitante llegue a los talleres. Los datos del próximo evento tienen que ser fáciles de encontrar, incluso si nadie se queda a mirar la animación.

La referencia es la portada en [index.html](index.html). Los valores que usa el navegador están en su bloque `:root`; si cambian, actualiza esta guía en el mismo PR.

## Colors

- **Noche, tinta y niebla.** El fondo oscuro le da espacio al cielo; las secciones claras permiten leer con calma. Usa tinta para texto sobre niebla.
- **Morado y lavanda.** Son parte de la identidad de Cúmulo. Conserva los dos morados del [logo](assets/cumulo-logo.svg) y su silueta. Usa la lavanda para acentos sobre oscuro donde conserve contraste.
- **Celeste.** El punto de la nube, la tilde del logo y las gotas comparten ese detalle. No lo uses para competir con cada título o botón.

## Typography

Noto Sans para títulos, texto y controles. La portada se reconoce por sus titulares grandes y frases cortas. «Ver próximos eventos» dice más que «Explorar experiencias».

## Layout

El contenido usa un ancho máximo de `1200px`. La portada abre con el mensaje y las acciones, seguido por la vitrina de eventos. Aprovecha los ajustes que ya existen a `1040px`, `860px` y `560px`. En pantallas estrechas, deja que el contenido se apile; no achiques la letra para salvar una fila.

## Components

- **Portada.** El cielo usa cuatro estados según la hora de Cochabamba: noche, amanecer, día y atardecer. Mantén las capas del valle detrás del texto y su desplazamiento continuo, sin huecos ni dos Cristos visibles a la vez. La lluvia de ideas aparece a intervalos aleatorios, cae delante de los edificios hasta salir por abajo y, a veces, trae un relámpago localizado bajo la nube.
- **Botones.** Reutiliza las variantes de `.btn`: blanco sobre oscuro, oscuro sobre claro y contorno para acciones secundarias. Deja visible el foco. Usa un enlace para navegar y un botón para actuar en la página.
- **Vitrina.** Muestra título, fecha, hora, lugar y una ruta clara a la inscripción. Conserva el enlace directo a Luma cuando haya un formulario incrustado; no obligues a esperar a que cargue el marco.

## Do's and Don'ts

- **Mira el sitio en móvil y escritorio.** El título y la inscripción deben seguir visibles sin desplazamiento horizontal. Comprueba que el foco de teclado se distinga en las secciones claras y oscuras.
- **Respeta el movimiento reducido.** El cielo puede seguir indicando la hora, pero la lluvia y los relámpagos son decorativos y se desactivan.
- **No cambies de identidad por un ajuste puntual.** Si el problema es un botón o una fecha difícil de leer, arregla eso antes de proponer otra paleta, tipografía o ilustración.
