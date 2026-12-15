# Cúmulo · Comunidad Cloud UPDS Cochabamba

`HECHO EN COCHA` · `PORTADA ESTÁTICA` · `PRIMER PR BIENVENIDO`

> La nube también se construye desde Cochabamba.

Esta es la web de Cúmulo, la comunidad estudiantil de la UPDS Cochabamba que aprende cloud haciendo talleres, charlas y proyectos. Si encontraste un enlace roto camino a un taller o tuviste que hacer zoom para leer la hora en el celular, ya tienes un buen primer aporte.

## ¿Dónde meto mano?

| Si quieres cambiar… | Empieza aquí |
| --- | --- |
| El texto o el diseño de la portada | [`index.html`](index.html) |
| La página de error | [`app/not-found.jsx`](app/not-found.jsx), o [`404.html`](404.html) para el respaldo portable |
| La fecha, el lugar, la inscripción o una ficha de GitHub | Panel editorial, solo organizadores autorizados |
| La interfaz del panel editorial | [`app/admin/editor.jsx`](app/admin/editor.jsx) y [`app/admin/admin.module.css`](app/admin/admin.module.css) |
| Los enlaces de la comunidad o cómo funciona la vitrina | [`assets/main.js`](assets/main.js) |
| Logotipos, imágenes e iconos | [`assets/`](assets/) |
| Las cabeceras y el build de Amplify Gen 3 | [`next.config.mjs`](next.config.mjs) y [`amplify.jsonc`](amplify.jsonc) |

Antes de tocar la portada o el panel, lee la [guía de diseño](DESIGN.md). Si trabajas con un agente, las [reglas del repo](AGENTS.md) le indican qué leer, qué conservar y qué comprobar.

## Prueba la web en tu compu

Desde la raíz de un clon limpio, levanta el servidor con Python 3:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abre [la portada local](http://127.0.0.1:8000/). Estará en modo limitado: puedes probar diseño y navegación, pero no muestra contenido de la agenda ni del catálogo. La petición de `backend-config.js` puede dar 404 en este servidor. Usa Python solo en tu máquina y no desde un clon que contenga secretos o respaldos: puede servir archivos ignorados por Git.

Para probar el build completo, usa Node 24 y `npm ci`, `npm test`, `npm run build` y `npm start -- --hostname 127.0.0.1`. Sin backend, el panel explica que el entorno no está configurado. Para probar el flujo real de edición sin tocar AWS, instala una AWS CLI v2 que reconozca `aws amplifygen3`, inicia Docker o Finch, y ejecuta `aws amplifygen3 local run` desde este repositorio. Usa los usuarios locales provisionados con `aws amplifygen3 local backend user` y Mailpit. Si el CLI no arranca Next automáticamente, usa `npm run dev` con `AMPLIFY_BACKEND_URL` y `AMPLIFY_BACKEND_PUBLISHABLE_KEY` del backend local; ambos se resuelven al iniciar el build. Nunca uses producción para pruebas.

La cabecera de [`tests/sql/gen3-bootstrap.sql`](tests/sql/gen3-bootstrap.sql) tiene el comando para reproducir las pruebas SQL en PostgreSQL vacío y desechable. Simula los roles locales; no reemplaza comprobar los permisos a través de la Data API real.

## De una idea a un PR

1. Si es un cambio grande de diseño, navegación o infraestructura, coméntalo con la comunidad antes. Los cambios de contenido de talleres y proyectos se hacen en `/admin`, no por PR.
2. Actualiza tus referencias con `git fetch origin` y crea una rama de trabajo desde `origin/develop`, por ejemplo `git switch -c fix/enlace-comunidad origin/develop`. No hagas push directo a `develop` ni a `main`.
3. Abre un pull request (PR) con base `develop`. Cuenta **qué cambió, por qué y cómo lo probaste**. Si cambia algo visual, agrega capturas de móvil y escritorio; si es un bug, deja los pasos para verlo. Pide revisión y espera a que pasen las comprobaciones antes de fusionar.
4. Para publicar código, una persona responsable abre un PR de promoción con base `main` y origen `develop`. Revisa el conjunto de cambios y las pruebas antes de fusionarlo. Fusionar a `develop` integra el trabajo; fusionar a `main` es el paso que puede disparar el despliegue de producción en Amplify.

## Antes de pedir revisión

- **Un PR, una idea.** Un taller nuevo no necesita que reordenes toda la portada. Mantén la web estática; si algo se resuelve con HTML, CSS o JavaScript del navegador, no metas una dependencia por costumbre.
- **Pruébalo como quien llega por primera vez.** Revisa a 320 y 390 px y en escritorio; recorre los controles con `Tab` y comprueba el texto ampliado. Si tocaste una animación, prueba también con movimiento reducido. Ejecuta `npm test` y comprueba la compilación si cambiaste código; añade la suite SQL local si tocaste migraciones o contratos editoriales.
- **Que nadie llegue a la hora equivocada.** En el panel verifica inicio, fin y lugar en hora de Bolivia (`-04:00`), abre la inscripción real de Luma y previsualiza antes de publicar.
- **No subas lo que no pondrías en la portada.** Nada de credenciales, `.env`, volcados Repomix, materiales internos ni datos o fotos de personas sin permiso. Que el repo sea privado no convierte un archivo servido por la web en privado. Un botón bloqueado por fecha tampoco protege una descarga.
- **Usa IA si te ayuda, pero revisa el resultado tú.** Si no puedes explicar una línea del cambio, todavía no está lista para revisión. Lo mismo vale para el texto: mejor un dato útil que tres párrafos que podrían salir en cualquier web.

## Operación editorial

1. Da de alta una cuenta por persona con el CLI de Gen 3, en el entorno explícito. No compartas contraseñas: crea una aleatoria, verifica la identidad de la persona e indícale que pida un enlace de recuperación desde `/admin`. El acceso usa correo y contraseña, sin registro público.
2. El operador consulta el ID de esa cuenta con `aws amplifygen3 backend user get --env <entorno> --email <correo>` e inserta el ID comprobado en `public.admins` con una conexión SQL autorizada. No se copian IDs entre entornos. Para una baja, retira su fila de `public.admins` y revoca sus sesiones o bloquea la cuenta con las herramientas oficiales. Prueba estas operaciones en local y preview antes de hacerlas en producción.
3. En **Eventos**, pega el enlace, ID o código oficial de Luma. Verifica inicio, fin y lugar; la portada genera su propio formulario y mantiene el enlace directo. En **Laboratorio**, pega la URL raíz del repo y confirma sin iniciar sesión en GitHub que se puede visitar y difundir. La vista previa muestra cambios sin guardar, sin abrir enlaces ni cargar imágenes externas del borrador. Guardar no cambia la versión visible; publicar y retirar son acciones separadas y no requieren desplegar código.
4. Para recuperar el borrador del primer taller desde los datos heredados, `npm run import:legacy --silent` emite un JSON v1 con ID estable, sin links pendientes ni publicación. La hora aprobada para la web es 20:45 de Bolivia; no sobrescribas el cierre al volver a importar desde Luma sin verificarlo. Ensaya la importación en local con `cumulo_private.restore_content(…::jsonb)` desde SQL autorizado. Importar por segunda vez omite IDs existentes. Confirma los datos en el panel antes de publicar.

## Disponibilidad y despliegue

Sitio en producción: [cumulo.amplify.app](https://cumulo.amplify.app/)
- **Política de despliegue:** solo `main` despliega a producción. Las ramas de trabajo y los PR a `develop` pueden generar despliegues en el entorno aislado `preview`. Antes de compartir un enlace de prueba, verifica el entorno y el SHA desplegado en Amplify. Hacer `develop` predeterminada en GitHub no cambia los disparadores de Amplify.
- Verifica cuenta, región, app, dominio, cuotas y titular de alertas. No actives cobros. Antes de promover código editorial, revisa `npm run build:amplify`, las migraciones y los permisos con un backend local de prueba. Si se aprueba un candidato en producción, desactiva primero su promoción automática: una compilación candidata puede aplicar migraciones aunque no cambie el dominio público. En su URL directa verifica HTTPS, cabeceras, contenido, permisos, inicio de sesión y orígenes de auth; promueve solo el despliegue revisado y autorizado. Volver a un despliegue anterior no revierte la base de datos.
- Antes de cada taller revisa uso y `Last used` en `aws amplifygen3 app get --app <app>`, abre agenda y panel y verifica Luma. Configura alertas de cuotas para el titular. Dormir no es pausar: la primera petición despierta un backend dormido; si está pausado por inactividad, un operador ejecuta `aws amplifygen3 backend resume --app <app>` y espera `READY`. Si se agotó BCU, esperar el ciclo siguiente; si es almacenamiento, diagnosticar y exportar antes de considerar cualquier borrado. No hay pings programados. La portada mantendrá enlaces de comunidad mientras el hosting siga público; si el hosting también se suspende, difundir el enlace de Luma en el canal de la comunidad.
- Tras cambios relevantes y antes de migraciones, exporta el resultado de `select cumulo_private.export_content();` desde una conexión SQL autorizada a almacenamiento privado bajo control del equipo. No lo subas al repo ni al hosting. La exportación de borradores desde el panel es para consulta, no sustituye la copia de recuperación: solo la copia de operador tiene las dos versiones. Para recuperar, ensaya `cumulo_private.restore_content(…::jsonb)` en un entorno desechable; inserta solo IDs nuevos y restaura borradores por defecto. Usa el segundo parámetro `true` solo si se aprueba también recuperar las versiones públicas. Los usuarios se reprovisionan; un rollback del código no restaura PostgreSQL y Basic no ofrece recuperación a un punto en el tiempo.
- Para una copia estática portátil, usa exclusivamente el JSON de `select public.public_feed();` o «Exportar portada» en el panel y ejecuta `npm run export:static -- feed-publico.json carpeta-nueva`. Revisa los archivos antes de compartirlos: no crearán un hosting alternativo. El export es una fotografía, no recibe retiros ni actualizaciones posteriores; no lo pongas en línea sin una decisión operativa explícita.
