<!-- source: d04a16b8f1c7 -->
# Lleva tus chats y juega en un teléfono

Qué camino elegir cuando quieres tus chats en un teléfono, en otro ordenador o en otra copia de Molfar Vertep. Las mismas preguntas están en el menú de cuenta, «Teléfono y otros dispositivos».

## ¿Qué camino necesito?

| Lo que quieres | Qué hacer |
|---|---|
| Jugar en un teléfono, el ordenador sigue encendido | Abre la Molfar Vertep del ordenador en el teléfono. No se mueve nada. |
| Jugar en un teléfono Android sin el ordenador | Instala la app de Android y luego usa sincronización. |
| Mudarte a otro ordenador | Usa sincronización. |
| Pasar de `Molfar-Vertep.bat` a la aplicación de escritorio | La aplicación de escritorio abre los mismos chats. No se mueve nada. |
| Guardar una copia por si algo se rompe | Exporta un archivo de copia de seguridad. |

## En un teléfono, mientras el ordenador está encendido

1. En el ordenador, abre Ajustes, «Servidor» y activa «Permitir otros dispositivos de mi red». Aparece un código QR.
2. Apunta la cámara del teléfono al código. Ambos deben estar en el mismo Wi-Fi.
3. Inicia sesión con el mismo nombre y contraseña.

Son los mismos chats, así que lo que escribes en el teléfono aparece enseguida en el ordenador. Esto también funciona en un iPhone. Cuando el ordenador se duerme o Molfar Vertep se detiene, el teléfono no puede llegar a él.

## En un teléfono Android, sin el ordenador

1. En el teléfono, instala la app de Android: el archivo `.apk` de la página de versiones en GitHub. Crea una cuenta en ella.
2. En el ordenador, abre «Sincronizar dispositivos» en el menú de cuenta, inicia sesión con Google y pulsa «Enviar».
3. En el teléfono, abre «Sincronizar dispositivos», inicia sesión con la misma cuenta de Google y pulsa «Recibir».

A partir de ahí pulsa «Enviar» donde dejas y «Recibir» donde sigues. No hay app para iPhone.

## A otro ordenador, o a otra copia en este

1. En la copia antigua, abre «Sincronizar dispositivos» e inicia sesión con Google. Sin Google, elige una carpeta que ambas copias puedan abrir: un USB o una carpeta compartida.
2. Para llevar también tus claves API, actívalas en «Qué viaja» y pon una frase de contraseña. Si no, tendrás que introducir las claves otra vez.
3. Pulsa «Enviar» y espera a que termine.
4. En la copia nueva, crea una cuenta y abre «Ya tengo mis chats en otro sitio» en la pantalla de bienvenida. Conecta la misma cuenta de Google o carpeta y pulsa «Recibir».

Haz el paso 4 antes de instalar apps en la copia nueva: así no te pregunta nada. Si te pregunta qué versión quedarse, elige «Tomar la sincronizada». La copia antigua lo conserva todo. Después de la mudanza, cada copia tiene sus propios chats nuevos hasta que sincronicies otra vez.

## De Molfar-Vertep.bat a la aplicación de escritorio

En su primer arranque, la aplicación de escritorio encuentra la copia que inicias con `Molfar-Vertep.bat` y ofrece abrir sus chats. No se copia nada: ambas formas de iniciar funcionan entonces con la misma carpeta. Iníciala de una forma a la vez.

Si elegiste "Start empty", o tu copia está en otro sitio, haz clic derecho en el icono junto al reloj y elige "Folder with my chats…". Ahí también puedes volver a la carpeta habitual.

## Un archivo de copia de seguridad

Ajustes, «Copia de seguridad», «Exportar perfil» crea un solo archivo. Contiene un perfil de hasta 512 MB. Uno más grande, normalmente por muchas imágenes, no cabe: usa sincronización.

Ver también [[devices]], [[desktop-app]].
