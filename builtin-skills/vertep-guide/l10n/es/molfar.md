<!-- source: cd84ae9fc9b0 -->
# Molfar, tu agente

Molfar es el agente de IA integrado en Molfar Vertep. Aquí todo son archivos simples, y él edita esos archivos por ti. Lee esta página si quieres cambiar algo de tus apps y no quieres hacerlo a mano.

## Dónde vive

Abre la fila «Molfar» en la página de inicio. Tiene su propia pestaña, la página del agente. Escribe en la caja y pulsa Enter para enviar (en un teléfono, Enter hace un salto de línea y el botón de flecha envía). Escribe `/` para comandos y plantillas, o `@` para nombrar un archivo o una cosa de una app (un personaje, lorebook, preset, persona, grupo, mundo, agente, chat o registro de Chronicle) para que mire exactamente ese. La lista muestra lo que escribes tras `@` como su línea de búsqueda; las fichas debajo muestran solo un tipo, o solo archivos.

Stop termina una ejecución al instante; esa respuesta dice entonces «Stopped», para que una respuesta cortada nunca parezca terminada. Una respuesta que no se pudo dar dice «Failed» con el motivo; si aún no se hizo nada, «Try again» envía el mismo mensaje otra vez. Los avisos y errores aparecen arriba a la derecha: un aviso desaparece solo, un error se queda hasta que lo cierras, y «Show all» abre uno largo completo.

Con una app abierta, «Dividir» pone a Molfar a la izquierda y la app en vivo a la derecha, para que la veas cambiar mientras preguntas. En un teléfono es simplemente otra pestaña.

## Qué puede hacer

Molfar puede recorrer muchos archivos a la vez, como todas las tarjetas de personaje o todas las entradas de un lorebook. Pregunta cosas como “¿Cuántas tarjetas no tienen etiquetas?”, “¿Qué entradas están desactivadas?” o “¿En qué se diferencian estos dos libros?”. Calcula la respuesta en tu ordenador y envía al modelo solo el recuento y una muestra breve, así que estas preguntas salen baratas. Si no pudo leer un archivo, lo dice, porque entonces el recuento lo deja fuera.

También puede cambiar el mismo campo en varios archivos en un solo paso. Primero se comprueba cada archivo: si una comprobación falla, no se escribe nada. Si un archivo cambia mientras trabaja, informa de qué archivos se cambiaron y cuáles se dejaron como estaban.

- Cambiar una app: sus pantallas, comportamiento, colores, disposición.
- Crear una app nueva desde una base y luego desarrollarla contigo.
- Editar datos dentro de las apps, por ejemplo tarjetas de personaje y lorebooks, incluso muy grandes.
- Añadir plugins y cambiar temas.
- Generar imágenes con los modelos de imagen que configures.
- Mirar una imagen: una captura que adjuntaste o un archivo de imagen en el espacio de trabajo. Si su propio modelo no puede ver, el «Modelo de visión» de «Conexiones y modelos» mira y se lo cuenta.
- Guardar notas y proponer entradas de memoria y habilidades.
- Si eres el administrador, ayudar con cuentas y ajustes del servidor. Cada cambio de ese tipo espera tu aprobación.

Mira antes de cambiar, trabaja en pasos pequeños, revisa su trabajo y termina con un informe breve de qué cambió y cómo deshacerlo. Mientras trabaja, la línea sobre su respuesta nombra con palabras sencillas el paso en el que está («Reading a file», «Changing settings»), cuenta los pasos cuando termina y nombra el paso que haya fallado. Debajo, la lista de pasos queda abierta: las lecturas y búsquedas se agrupan en una línea «Looked around», su razonamiento en una línea «Reasoning», y cada cambio es un paso propio con su diff. «Steps / Master view», arriba de la lista, cambia al registro en bruto (el nombre propio de cada herramienta, sus argumentos y cuánto tardó) con un enlace al prompt en el Inspector. Tu última elección se mantiene para todos los chats.

## Su nombre, su imagen y tus colores

En Ajustes > Molfar, el bloque «Name and portrait» te permite llamarlo de otra forma y darle tu propia imagen. El nombre aparece en toda la app, en las notificaciones y en la guía, y él responde a él. «Use the default name» y «Use the default picture» devuelven a Molfar. La imagen se recorta a un cuadrado. Solo tú puedes cambiarlos: él no puede. En sus instrucciones permanentes puedes escribir `{{agent}}` donde deba decir su propio nombre.

Para cambiar los colores de la interfaz, abre el menú de arriba a la derecha y pulsa «New theme from this one» bajo Theme. Guarda los colores que ves ahora como un archivo, `themes/<name>.json`, y cambia a él. Luego pídele a Assistant que los cambie: escribe @, elige ese archivo y di qué quieres, por ejemplo «make the accent closer to maroon and the dark colours a little more blue». Ves el cambio antes de pulsar Apply. Si Assistant fuera a usar un nombre de color que no existe, o a dejar el texto difícil de leer, se corrige antes. El modo Agent también puede crear un tema desde cero, con la habilidad «shell-theme».

## Qué pide primero

- **Peticiones grandes o poco claras.** Para una app nueva o una función grande, hace primero unas preguntas con opciones.
- **Archivos protegidos.** Por defecto, los archivos fuente de una app y su página principal están protegidos, igual que sus propias instrucciones permanentes y el archivo de parámetros del modelo. Una tarjeta pregunta «Allow» o «Don't allow», y la respuesta cubre solo esa solicitud. Editas la lista en Ajustes, Molfar.
- **Coste.** Antes de una tarea grande, una generación de prueba de pago o una imagen de pago, muestra una estimación y espera tu sí. Cuando das el visto bueno a una tarea grande, una barra fina sobre la caja de mensajes compara lo que lleva gastado la ejecución con esa estimación («80% of the estimate · $0.40 of $0.50»), con Review (cada paso completo) y Stop. Desde el 80 % se vuelve ámbar y dice «Close to the estimate», y al superarla «Over the estimate». Solo mide: nada se detiene por sí solo cuando se agota la estimación. Cambia esto en Ajustes, Molfar, Control de costes.
- **Comandos de shell.** Según el modo, abajo.
- **Cambios en los datos de una app.** Una app puede pedir que Molfar pregunte antes de cambiar sus datos a través de ella; Roleplay lo hace al aplicar o deshacer cambios en una tarjeta de personaje. Una tarjeta muestra la pregunta de la app, lo que cambiaría y los dos botones de la app («Apply» y «Skip», si la app no nombra otros), en cualquier modo, también en Works on its own. Solo con un sí se envía el cambio; con un no no se escribe nada y él sigue sin él.

Un sí o un no sobre un paso que está a punto de dar (un archivo protegido, un comando de shell, una entrada de memoria, un coste) aparece dentro de ese paso en su respuesta, marcado «Waiting for you», con el comando o el diff, las opciones y «Skip and explain» para decir que no con un motivo que él lee. La lista de pasos se abre sola, y una línea sobre la caja de mensajes indica que espera, con «Show» para volver al paso. Una pregunta que te hace (con opciones o con tus propias palabras) se queda sobre la caja de mensajes.
- **Una tarea muy larga.** Cada 150 llamadas a herramientas pregunta si seguir; «Stop» hace que informe de lo que está hecho y lo que queda. Con el control de costes desactivado, no pregunta.

También se detiene por sí mismo cuando da vueltas en círculo: la misma llamada con la misma respuesta se rechaza a partir de la quinta vez, y tras muchos rechazos la ejecución termina con una línea que lo indica. Lo que cambió se mantiene.

## Cómo se ejecuta un mensaje

La fila sobre la caja de mensajes reúne todo lo que decide cómo se ejecuta tu próximo mensaje: cuánto hace Molfar, el modelo y su razonamiento, y los permisos. Mientras trabaja, un cambio ahí se aplica al siguiente mensaje. Como Agent también lee un mensaje que envíes mientras tanto, después de su paso actual. Una respuesta rápida y Assistant no leen ninguno: tus palabras esperan en la caja hasta que la respuesta termine.

- **Quick answer** (2 llamadas al modelo) es el mostrador de consultas de la guía: pregunta cómo funciona algo en Molfar Vertep o en una app instalada. La primera llamada elige las páginas de la guía que responden a la pregunta, la segunda responde a partir de ellas, con los pasos. Sin herramientas, sin archivos, sin mensajes anteriores, así que es barato y rápido. Cuando la guía no cubre la pregunta, la respuesta lo dice y nombra las páginas más cercanas. Si le pides hacer o comprobar algo en tu espacio de trabajo, la respuesta dice que eso es trabajo de Agent y ofrece «Ask again as Agent». Una respuesta rápida va marcada «Quick answer».
- **Assistant** trabaja sobre hasta 3 archivos que eliges con @: una tarjeta, un lorebook, un preset, un agente, un mundo, un chat, un registro de Chronicle o cualquier archivo de texto. Lee solo esos archivos y tus palabras. O bien responde sobre ellos (por ejemplo, resume un chat o juzga una tarjeta) o cambia uno de ellos, mostrado como diff con «Apply» y «Don't apply»; no se escribe nada antes de que pulses Apply. Una imagen guardada dentro de un archivo, como el retrato de una tarjeta, no cuenta para el tamaño máximo del archivo y se queda como está. Los chats solo se leen, nunca se cambian. En un chat que solo planea, muestra el cambio y no escribe nada. Si el archivo cambió mientras la tarjeta estaba abierta, no se escribe nada y la respuesta lo dice. Una petición demasiado grande para él termina con «Ask again as Agent». La respuesta va marcada «Assistant» junto con cómo terminó.
  Junto a Assistant en el menú (debajo en un teléfono) eliges el máximo de llamadas que un mensaje puede hacer: 1-2 (por defecto), 2-3, 3-5 o 5-7. Un presupuesto mayor permite que un cambio largo vaya por pasos, aún con un solo Apply al final. Si las llamadas se agotan antes, recibes la parte hecha hasta ahora para aplicarla, y la respuesta dice que elijas más llamadas o preguntes de nuevo por el resto.
- **Agent** (muchas llamadas) trabaja en tu espacio de trabajo: lee, cambia y comprueba archivos, apps y ajustes.

La última elección se mantiene para todos los chats hasta que la cambies.

En un proyecto, un chat nuevo empieza con el modelo y el razonamiento que elegiste por última vez en ese proyecto.

Junto al modelo, una pequeña marca dice dónde se ejecuta: «On this machine» (un modelo en tu propio ordenador o en tu red doméstica) o «Cloud» (en el proveedor, por internet). Si la lista de modelos no dice dónde se ejecuta un modelo, pone «Not known». En un teléfono esa misma línea está al final de la hoja del modelo.

Bajo cada respuesta, una línea dice lo que ha costado, por ejemplo «2 model calls · 6 tool calls · 12.0k tok». Tócala para ver los detalles. Los recuentos de tokens son los del propio proveedor; cómo se reparte la entrada entre prompt, herramientas, tareas anteriores y resultados de herramientas es una estimación de Molfar. Si el proveedor no informó de recuentos, la línea dice «usage not reported» en lugar de 0. El inspector de prompts marca las respuestas rápidas y las peticiones de Assistant, y las lista con el chat al que pertenecen.

## Modo

El selector de permisos de esa fila (el escudo) decide qué puede hacer sin preguntar. Cada chat guarda su propia elección; un chat nuevo empieza con la última que usaste.

- **Works on its own** planea primero los cambios grandes y luego edita y ejecuta comandos.
- **Asks before commands** se salta el paso de planear y te muestra cada comando de shell para que digas que sí.
- **Only plans** solo lee y planea, y no cambia nada. Después de un plan, «Apply proposal» pasa a Works on its own y lo lleva a cabo.

## Cómo deshacer

Debajo de una respuesta que cambió algo ves una línea, como «Changed 3 files · memory +1 · 2 questions», con «What changed» (la lista de archivos, entradas de memoria y habilidades) y Undo. Undo pregunta primero, luego devuelve el código de cada app a como estaba antes de esa ejecución y olvida las entradas de memoria que guardó la ejecución. Tus chats y subidas se quedan. Una habilidad que guardó la ejecución, una entrada que sustituyó a otra más antigua, o una entrada que él quitó («memory −1») no se deshace ahí; cámbialas en Memory and skills. Los ajustes de proyecto de una app también tienen Checkpoints: puntos guardados del código de la app, que Molfar toma antes de cambiarla. Puedes añadir los tuyos con «Save checkpoint», y Restore pregunta primero. Cada restauración se guarda a su vez, así que se puede deshacer.

## Memoria y habilidades

«Memory and skills» está en el menú ⋯ de la parte superior del chat. Se abre como tarjetas: About you and everything, una tarjeta por cada proyecto que tiene memoria, Skills, My commands (tus propios prompts de la carpeta de comandos), Templates y el inspector de prompts; una tarjeta abre su editor, y Back vuelve a las tarjetas. La caja de búsqueda sobre las tarjetas busca en toda la memoria. La memoria guarda lo que él conserva entre chats; propone entradas y solo guarda una cuando estás de acuerdo. Pídele que olvide algo y te muestra la entrada con «Remove», «Later» y «Keep»; solo «Remove» la borra. Las habilidades son instrucciones cortas para un tipo de trabajo; «New skill» escribe una e «Improve with Molfar» la refina. Consulta [[projects-and-chats]] para las específicas de cada proyecto.

### El buzón

La campana de la parte superior de la página guarda lo que te espera, con un número cuando hay algo. Una tarjeta que propone una entrada de memoria o una habilidad tiene tres respuestas: «Save», «Later» y «Skip». «Later» deja la propuesta en el buzón, y lo mismo ocurre con una tarjeta que nadie respondió y con una sugerencia que Molfar hace tras una tarea larga.

- Una entrada de memoria se puede editar antes de guardarla. Una habilidad se muestra completa, o como diff cuando modifica una habilidad que ya tienes, y se guarda tal como se muestra. Para cambiarla, omítela y dile a Molfar qué corregir.
- «Skip» se recuerda, así que Molfar no vuelve a traer la misma propuesta. «Skip all» vacía la lista.
- Un chat que terminó mientras estabas en otro chat también espera en el buzón, con «Open» y «Dismiss». La lista de chats lo marca igual.

## Bueno saber

- Modelos pequeños o gratuitos: «Modo para modelos pequeños» en Ajustes, Molfar, envía un prompt más corto.
- El inspector de prompts (menú ⋯ de arriba) muestra lo que de verdad se envió al modelo. Su total con «≈» es la estimación propia del motor, contada por lo alto; «in / out» es lo que contó el proveedor. La vista previa del prompt de Roleplay cuenta con otro método, y por eso muestra un número menor para el mismo prompt.
- Los chats largos se pueden condensar en un resumen con «Compact conversation» o `/compact`.
- Las palabras usadas aquí se explican en [[glossary]].
