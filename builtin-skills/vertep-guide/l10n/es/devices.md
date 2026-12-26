<!-- source: afd7b7a26dbf -->
# Dispositivos, sincronización y copias de seguridad

Cómo usar Molfar Vertep en un teléfono, llevar tus historias de un dispositivo a otro, instalarlo como una aplicación y mudarte a una computadora nueva. ¿No sabes cuál de estas necesitas? Empieza por [[moving]].

## Abrirla desde un teléfono

En Ajustes, Servidor, «Permitir otros dispositivos de mi red» deja que un teléfono u otro ordenador de la misma red abra Molfar Vertep. Un código QR muestra la dirección; escanéalo con la cámara del teléfono. Cada cuenta sigue necesitando su contraseña. Los teléfonos solo permiten el micrófono e instalar como app con HTTPS, así que para esas cosas activas «Usar HTTPS» en la misma sección. Estas secciones son visibles para el administrador.

## Instalarla como una app

«Instalar app» en el menú de cuenta coloca Molfar Vertep en tu pantalla de inicio o en la lista de apps del ordenador. Entonces se abre en su propia ventana, sin la barra del navegador, pero el navegador sigue funcionando por debajo. En un ordenador también hay un programa que no necesita navegador: [[desktop-app]]. En un iPhone muestra dónde lo guarda Safari: Compartir y luego Añadir a pantalla de inicio. Un teléfono que abre tu ordenador en una dirección http necesita https primero, y el diálogo explica cómo. Una app abierta también tiene «Pantalla completa», que la abre en su propia pestaña del navegador que puedes instalar.

## Sincronización

«Sincronizar dispositivos» en el menú de cuenta, o Ajustes, Sincronización. Inicia sesión con Google una vez en cada dispositivo. Cuando dejes de jugar, pulsa «Enviar»; en el otro dispositivo pulsa «Recibir» y continúa. Después de la primera vez solo viaja lo que cambió. El modelo de embeddings que usa un dispositivo (Ajustes, Memoria) no se sincroniza: cada dispositivo conserva su propia elección.

- Tú eliges qué viaja: apps y sus datos, los chats y proyectos de Molfar, imágenes, sonido y vídeo, y claves de API con ajustes de MCP. Las claves viajan solo si las activas, protegidas con una frase de contraseña que escribes en cada dispositivo.
- Si lo mismo cambió en ambos dispositivos, eliges qué versión conservar. La lista está ordenada por app (Roleplay, Social, Molfar y los propios ajustes del motor), y bajo cada una en carpetas cerradas: Chats, Presets, Lorebooks, Mundo y demás. «Mía» o «Sincronizada» en una carpeta responde por todo lo que hay en ella; abre una carpeta para responder una por una. «Conservar la mía» y «Tomar la sincronizada» arriba responden por todo a la vez. La versión que no conservas se guarda durante 30 días.
- Un chat de Roleplay es una sola elección. Su Mundo, Dashboard y memoria van con él, y la línea bajo el chat dice cuáles de ellos cubre la elección. Así nunca acabas con los mensajes de un dispositivo y el Mundo del otro.
- El código de una app siempre va entero. Si actualizaste una app a versiones distintas en dos dispositivos, se conserva la más nueva sin preguntar. Si su código se editó a mano en uno de ellos, hay una sola pregunta en «Código de la app», y nombra ambas versiones. Para esto, actualiza Molfar Vertep en todos los dispositivos: si el otro subió los datos con un motor más antiguo, también verás la pregunta; elige entonces la versión más nueva.
- Los archivos que Roleplay y Social escriben por su cuenta (contadores, temporizadores, listas que vuelven a construir) no se preguntan. Gana la versión más nueva, y la lista dice cuántos se resolvieron así.
- También hay una opción «Carpeta» para una carpeta sincronizada (Syncthing, Google Drive para escritorio) o una memoria USB.

## Copia de seguridad

Ajustes, Copia de seguridad exporta todo tu perfil: apps con sus datos, la memoria de Molfar y sus chats. Pulsa «Exportar perfil». Añade una contraseña para incluir tus claves de API, cifradas; sin ella, la copia no lleva claves y las introduces de nuevo. Importar muestra primero qué contiene. Al pulsar «Reemplazar mi perfil», tu perfil actual se guarda antes de reemplazarse.

Un archivo de copia de seguridad contiene un perfil de hasta 512 MB. Para uno más grande, y para ir y venir con frecuencia, usa «Sincronización».

## Solo una app

Los detalles de una app en la página de inicio tienen «Exportar app», que crea un archivo de copia de solo esa app. «Importar app» trae ese archivo. Consulta [[apps]].

Consulta también [[settings]].
