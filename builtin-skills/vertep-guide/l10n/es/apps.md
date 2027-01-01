<!-- source: f6bb1ac98d05 -->
# Apps

Cómo buscar, añadir, actualizar y quitar apps. Las apps son lo que de verdad usas: Roleplay es la principal.

## La página de inicio

Una pestaña nueva (+) abre la página de inicio, «¿Adónde?». Muestra Molfar y tus apps instaladas. En un ordenador, haz clic en una app para ver qué contiene y pulsa «Abrir»; los detalles también tienen «Exportar app» y, para las apps que tienen una fuente de actualización, «Buscar actualizaciones». En un teléfono, un toque la abre al momento y el botón (i) muestra los detalles. El icono de la papelera elimina una app tras preguntar, y esto borra sus datos de forma permanente.

Cada app abierta tiene su propia pestaña. Las pestañas se pueden arrastrar en cualquier orden y vuelven después de recargar.

## Con una app abierta

La barra de herramientas ofrece:

- «Dividir»: Molfar a la izquierda, la app en vivo a la derecha.
- «Pantalla completa»: la app en su propia pestaña del navegador, que puedes instalar como una app.
- «Plugins»: los plugins de la app y sus permisos; importa más desde git. Un plugin cuyos permisos aún no aprobaste no se ejecuta, y la app puede decir "waiting for its routes permission to be approved": el plugin muestra «Esperando tu aprobación» con el botón «Permitir» («Permitir todos» si esperan varios). Los plugins propios de las apps oficiales recuperan sus permisos solos. Debajo, «Hosts de imágenes» enumera los sitios desde los que las páginas de esta app pueden mostrar imágenes, además de lo que indican sus plugins: escribe nombres separados por comas («i.example.com», o «*.example.com» para sus subdominios) y pulsa «Guardar». «Ninguna imagen de otros sitios en esta app» cierra la puerta para todos los sitios, también para los de los plugins. «Imágenes que no se cargaron» enumera los sitios que el motor rechazó últimamente, con qué frecuencia y cuándo, con «Permitir» junto a cada uno: una pulsación añade el sitio y la imagen se carga la próxima vez. Cada sitio que permites conoce tu dirección cuando se carga una de sus imágenes, por eso nada está abierto de forma predeterminada.
- «Recompilar»: recompila la app ahora mismo. Mientras se compila, el botón pasa a «Compilando…» con un reloj (por ejemplo 1:23) y no se puede volver a pulsar; sobre la app aparece una línea fina que dice qué se está compilando («Empaquetando paquetes…» o «Compilando el código de la app…»), con el mismo reloj. La primera compilación puede tardar unos minutos, más en el teléfono: mantén la página abierta.

En un teléfono, estas tres opciones están en el menú de cuenta, y la entrada «Recompilar» muestra el mismo reloj «Compilando…».

Tras actualizar una app, esta se compila de nuevo la próxima vez que la abras, pero solo los archivos que cambiaron (y los paquetes solo si cambiaron), así que suele ser rápido. Ajustes > Desarrollador lista cada app con su compilación: «Compilada y al día», «Compilada antes. Se recompila al abrirla», «Aún sin compilar. Se compila al abrirla», «Falló la compilación» o «Compilando…» con el reloj mientras una se ejecuta.

## Cuando una app quiere leer otra app

Una app puede pedir leer archivos de otra app, por ejemplo Social leyendo tus personajes de Roleplay. La primera vez que abres una app así, aparece una pregunta: «¿Permitir que <app> lea tus datos de <other app>?», con para qué sirve y los archivos exactos. «Permitir» o «No permitir» son respuestas; «Decidir más tarde» vuelve a preguntar la próxima vez. Algunas apps también piden las imágenes que guardó la otra app (la pregunta lo indica entonces), por ejemplo Social mostrando el arte de tus personajes de Roleplay; una app así abre una imagen que conoce, no puede explorar las imágenes de la otra app. Es solo de lectura: la app no puede cambiar ni borrar nada de la otra app, y solo ve los archivos listados. Puedes cambiar tu respuesta cuando quieras: en la página de inicio, abre los detalles de la app y mira en «Acceso a otras apps». Si una actualización de la app pide más archivos, o también las imágenes, se te vuelve a preguntar. Quitar cualquiera de las dos apps olvida la respuesta.

## Mensajes de las apps

Una app oficial, como Social, puede avisar a Molfar Vertep de que algo te espera. Aparece un número pequeño en la pestaña de la app y, cuando llega algo nuevo, ves un aviso breve: una ventana emergente en la esquina inferior derecha mientras estás en Molfar Vertep mirando otra cosa, o una notificación del sistema cuando la ventana no está en primer plano (el navegador pide permiso una sola vez; el interruptor de las notificaciones del sistema está en Ajustes). No se muestra nada mientras miras la propia app. Para desactivarlo en una app, abre sus detalles en la página de inicio y desmarca «Notificaciones de esta app»; el número también desaparece. Al hacer clic en la ventana emergente se abre la app.

Solo lo hacen las apps oficiales y las que tú mismo autorices: consulta más abajo.

## Enlaces a Ajustes y Molfar

Una app oficial puede abrir Ajustes, tus otras apps o la página de inicio, y poner un borrador en el cuadro de mensaje de Molfar, que solo tú puedes enviar. Una app cuenta como oficial cuando esta copia de Molfar Vertep la instaló desde el repositorio oficial. Una copia que llegó de otra forma (una copia de seguridad, la sincronización, una carpeta copiada) se compara sola con la versión oficial, en «Actualizaciones» o cuando abres los detalles de la app. Si su código es el mismo, vuelve a ser oficial. Si se modificó, sigue sin ser oficial, y actualizarla no ayuda.

Para una copia así, o para una app tuya, abre sus detalles en la página de inicio y activa «Enlaces a Ajustes y Molfar». Está desactivado de forma predeterminada, solo abarca estos enlaces y «Mensajes de las apps», y se queda en este dispositivo. La app no obtiene acceso a tus claves ni puede cambiar los ajustes de Molfar Vertep. «Sustituir por la versión oficial» es la otra vía: el código de la app pasa a ser el oficial y tus datos se conservan.

## La Store

«Store» en la página de inicio muestra apps de Molfar Vertep (marcadas como «App oficial») y de la comunidad. Pulsa «Instalar»: primero ves qué incluye la app y a qué puede acceder, y nada se ejecuta hasta que confirmas. Instala solo lo que te dé confianza, porque las apps ejecutan código real en tu ordenador. «Actualizar» pide apps nuevas, y una insignia cuenta las añadidas desde la última vez que miraste.

## Apps nuevas e importadas

- «Nueva app»: ponle un nombre (el autor es opcional) y obtienes una base que Molfar desarrolla contigo.
- «Importar app»: desde un repositorio git o desde un archivo de copia hecho con «Exportar app». Primero se inspecciona, y nada se ejecuta hasta que hayas leído qué incluye y lo confirmes.

## Actualizaciones

El icono de descarga en la barra superior recibe un punto cuando hay algo pendiente. Muestra cada app y tiene «Comprobar ahora». Una app sin fuente de actualización muestra «Sin fuente de actualización» y un motivo breve. Una app instalada desde un archivo (un zip) no se puede actualizar aquí: para recibir actualizaciones, instálala desde la Store; esa copia es una app aparte, así que exporta antes el archivo si contiene datos que quieres conservar (el icono de la papelera borra una app y sus datos). Una app creada en este dispositivo (por Molfar, por ejemplo) o copiada a mano no tiene de dónde actualizarse. Instalar una app cuyo rango `engine` nombra un contrato de app que este motor no tiene (un número de versión de Molfar Vertep escrito ahí por error cuenta) se rechaza con un mensaje que lo explica; la fila del motor en el diálogo de actualizaciones nombra las apps instaladas que ya no encajan. «Actualizar todo» aparece cuando dos o más apps esperan, y nunca incluye a Molfar Vertep en sí.

Tus propios cambios se combinan con una actualización, y tus datos se conservan. Donde tus cambios se solapan con la versión nueva, nada cambia todavía: eliges «Conservar la mía», «Aceptar actualización» o «Pedir a Molfar que combine». Una actualización que instala paquetes nuevos o pide permisos nuevos espera tu aprobación.

## Dónde están los ajustes de una app

Los ajustes propios de una app están dentro de la app. Los Ajustes del shell guardan lo que comparten todas las apps: modelos, voz, imágenes, memoria, servidores MCP. Consulta [[settings]].

## Si una app falla

Cuando la compilación de una app falla, conserva su última versión buena, y su barra de error ofrece «Preguntar a Molfar», que le envía el problema en un chat nuevo. Consulta [[help-and-bugs]].
