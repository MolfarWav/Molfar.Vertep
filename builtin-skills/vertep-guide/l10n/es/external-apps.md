<!-- source: d968d4067553 -->
# Acceso para apps externas

Otra app de IA en tu ordenador, como Claude Desktop o Claude Code, puede leer tus tarjetas de personaje de Molfar Vertep. Úsalo cuando quieras comentar o revisar una tarjeta allí sin copiar textos a mano. Está apagado hasta que lo enciendas, y solo lee.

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

No puede cambiar nada. Nunca recibe chats, el libro de mundo propio de un chat, la memoria, los hábitos, las claves de API ni tus archivos.

## Pararlo

- **Quitar acceso** junto al nombre de la app la para al momento. Para volver a dar acceso, añade la app de nuevo.
- Desmarcar **Permitir que las apps externas lean** pone en pausa todas las apps y conserva la lista.
- El acceso también termina en su fecha.

La fila muestra cuándo leyó algo la app por última vez.

## Coste

Molfar Vertep no cobra nada por esto ni llama a ningún modelo. Pero lo que lee la otra app va a su propio proveedor de modelos, que puede cobrarte o descontarlo de tu plan.

> La otra dirección, las herramientas que llama el propio Molfar Vertep, es la lista que hay encima de este bloque. Consulta [[settings]].
