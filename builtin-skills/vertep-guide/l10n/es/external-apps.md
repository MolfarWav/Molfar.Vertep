<!-- source: f3dcb085e166 -->
# Acceso para apps externas

Otra app de IA en tu ordenador, como Claude Desktop o Claude Code, puede leer tus tarjetas de personaje de Molfar Vertep. Úsalo cuando quieras comentar o revisar una tarjeta allí sin copiar textos a mano. Está apagado hasta que lo enciendas. La app lee y, si se lo permites, puede pedirte un cambio; por sí sola no cambia nada.

## Encenderlo

1. Abre Ajustes y elige **Servidores MCP**. Solo el administrador ve el bloque **Acceso para apps externas**.
2. Marca **Permitir que las apps externas lean**.
3. Pulsa **Añadir app**, ponle un nombre, elige cuánto dura el acceso (1, 7, 30 o 90 días) y si también puede leer lorebooks. Luego pulsa **Añadir app** otra vez.
4. En **Configurar**, copia el texto para tu app. Para Claude Desktop, añádelo a su archivo de configuración y reinicia Claude Desktop. Para Claude Code, ejecuta el comando en una terminal.

Molfar Vertep tiene que estar en marcha mientras la otra app lee. Las dos funcionan en el mismo ordenador; un teléfono u otro ordenador no pueden usarlo.

## Qué puede leer la app

- La lista de tus tarjetas: nombres y etiquetas.
- Los campos de una tarjeta, unos pocos cada vez.
- Entradas de los lorebooks, si lo permitiste.

Nunca recibe chats, el libro de mundo propio de un chat, la memoria, los hábitos, las claves de API ni tus archivos.

## Dejar que pida un cambio

Bajo el nombre de la app hay un interruptor aparte, **Puede pedir cambios en las cartas**. Está apagado para todas las apps hasta que lo marques. Entonces la app puede pedir cambiar un campo de texto de una tarjeta cada vez, por ejemplo el escenario. El nombre, las etiquetas, los saludos, los lorebooks, los hábitos, el Alma y las imágenes quedan fuera de su alcance.

1. Cuando una app pide un cambio, aparece arriba el botón **Cambios por revisar**. La misma lista se abre desde Ajustes, **Servidores MCP**.
2. Lee el cambio: las palabras quitadas están tachadas y las nuevas, subrayadas. Los caracteres que no se ven aparecen como códigos, por ejemplo U+200B. Léelo aunque lo hayas pedido tú: un texto que la app leyó puede haberla engañado.
3. Pulsa **Aplicar este cambio**, **Rechazar** o **Rechazar e impedir que esta app pida más**.

- Una petición espera 30 minutos y una app puede tener 3 en espera. Al cerrar Molfar Vertep se pierden.
- Si la tarjeta cambió después de la petición, no se escribe nada y la app tiene que pedirlo de nuevo.
- **Deshacer** devuelve el texto anterior durante casi una hora después de aplicarlo.

## Pararlo

- **Quitar acceso** junto al nombre de la app la para al momento. Para volver a dar acceso, añade la app de nuevo.
- Desmarcar **Permitir que las apps externas lean** pone en pausa todas las apps y conserva la lista.
- El acceso también termina en su fecha.

La fila muestra cuándo leyó algo la app por última vez.

## Coste

Molfar Vertep no cobra nada por esto ni llama a ningún modelo. Pero lo que lee la otra app va a su propio proveedor de modelos, que puede cobrarte o descontarlo de tu plan.

> La otra dirección, las herramientas que llama el propio Molfar Vertep, es la lista que hay encima de este bloque. Consulta [[settings]].
