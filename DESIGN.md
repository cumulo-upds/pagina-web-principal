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
  morado-editorial: "#5323BF"
typography:
  body:
    fontFamily: "Noto Sans, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
rounded:
  tarjeta: "22px"
---

# Diseño de Cúmulo

## Portada

La portada empieza en el valle de Cochabamba, no en una consola de AWS. El cielo, el Cristo y los edificios sitúan a la comunidad antes de que el visitante llegue a los talleres. Los datos del próximo evento tienen que ser fáciles de encontrar, incluso si nadie se queda a mirar la animación.

La referencia es [index.html](index.html) y su bloque `:root`. La portada abre con el mensaje y las acciones, seguidos por la vitrina; el contenido usa un ancho máximo de `1200px`.

## Color y tipografía

- **Noche, tinta y niebla.** El fondo oscuro le da espacio al cielo; las secciones claras permiten leer con calma. Usa tinta para texto sobre niebla.
- **Morado y lavanda.** Son parte de la identidad de Cúmulo. Conserva los dos morados del [logo](assets/cumulo-logo.svg) y su silueta. Usa la lavanda para acentos sobre oscuro donde conserve contraste.
- **Celeste.** El punto de la nube, la tilde del logo y las gotas comparten ese detalle. No lo uses para competir con cada título o botón.

Noto Sans para títulos, texto y controles. La portada se reconoce por sus titulares grandes y frases cortas. «Ver próximos eventos» dice más que «Explorar experiencias».

## Componentes públicos

- **Valle.** El cielo usa cuatro estados según la hora de Cochabamba. Mantén las capas detrás del texto y su desplazamiento continuo, sin huecos ni dos Cristos visibles a la vez. La lluvia de ideas cae delante de los edificios y, a veces, trae un relámpago bajo la nube.
- **Botones.** Reutiliza las variantes de `.btn`: blanco sobre oscuro, oscuro sobre claro y contorno para acciones secundarias. Deja visible el foco. Usa un enlace para navegar y un botón para actuar en la página.
- **Vitrina y Laboratorio.** Distingue la carga inicial, la lista vacía y el contenido no disponible. La vitrina muestra título, fecha, hora y lugar, seguida de una agenda que distingue eventos próximos, en vivo y finalizados. Conserva el formulario incrustado de Luma y el enlace directo, también en móvil. El Laboratorio muestra fichas con enlaces a GitHub en la misma portada.
- **Móvil.** Aprovecha los cortes de `1040px`, `860px` y `560px`. Deja que el contenido se apile; recorta espacios antes de achicar letras, áreas táctiles o el formulario de Luma.

## Panel editorial

La referencia de `/admin` es [admin.module.css](app/admin/admin.module.css). Mantén fondo niebla, texto tinta, superficies blancas con bordes discretos y morado editorial para las acciones principales. Los estados llevan texto, no solo color: «Borrador», «Publicado» y «Cambios sin publicar». Distingue la versión publicada de una edición local todavía sin guardar.

- **Escritorio:** listado compacto de Eventos o Laboratorio y ficha; si hay ancho, muestra el formulario y la vista previa juntos.
- **Móvil:** lista → ficha, con «Editar / Vista previa» dentro de la ficha. Mantén las acciones en el flujo, sin una barra que tape campos al abrir el teclado. Al abrir una ficha o volver a la lista, lleva el foco al encabezado correspondiente.
- **Vista previa privada:** reutiliza el render público, se actualiza sin guardar y señala los datos imprescindibles que faltan. Los enlaces no navegan y el borrador no carga medios externos. El guardado y las confirmaciones de publicar o retirar siguen siendo acciones separadas.

## Verificación visual

- **Móvil y escritorio:** prueba a `320px`, `390px` y en escritorio. Comprueba que no haya desplazamiento horizontal, que el texto ampliado siga cabiendo y que se vea el foco de teclado.
- **Movimiento reducido:** el cielo puede seguir indicando la hora; la lluvia, los relámpagos y el brillo de carga son decorativos y se desactivan.
- **No cambies de identidad por un ajuste puntual.** Si el problema es un botón o una fecha difícil de leer, arregla eso antes de proponer otra paleta, tipografía o ilustración.
