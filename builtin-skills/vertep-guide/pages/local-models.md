# A model on this computer

Molfar Vertep can download a small text model and run it on your own computer. It is free, works without the internet after the download, and the text never leaves the computer. It is also weaker and slower than a cloud model, so give it small tasks. You do not need it if your connections work well for you.

## Download one

Open Settings, "Connections and models", "On this computer (optional)", and press "Show the models". There are three groups:

- **Light models**: questions about the app, sorting, short notes.
- **Medium models**: also small edits and filling in fields from a text.
- **Powerful models**: longer texts and harder requests, on a computer with much memory.

Each card shows the size of the download and how much memory the model needs. The memory is our estimate, not a measurement. If your computer has too little, the card says so and names a lighter model. "Details" shows the licence, where the file comes from, and what its publisher says about it.

Press "Download". With the first model the engine also gets llama.cpp, the program that runs it. You can close the window: the download goes on, and an interrupted one continues where it stopped. Every file is checked before it is used.

## Test it

"Test" asks the model two short questions, in English and in Ukrainian, and shows how many details were right, how long the first word took, the speed and the memory. This is measured on your computer. If the model did not answer in the asked form, give it no tasks.

## Give it tasks

"Tasks on this device" says what the model does here:

- **Molfar: Quick answer** and **Molfar: Assistant**: these two modes of Molfar use the model, whatever model is picked in the chat.
- **Background tasks of apps**: small jobs of an app that name no model of their own. Chat replies are not among them.

"As before, no model here" changes nothing. If the model fails, the task fails with a message; the text is never sent to the cloud instead. You can also pick the model by name in any model picker.

The choice belongs to this device. A sync or a backup brings your chats and cards, never the model, its settings or its tasks, so a phone with the same workspace downloads nothing.

## Memory and speed

- The first answer is slow, because the model has to be loaded. After ten idle minutes it leaves the memory; "Free the memory" does it at once.
- "Context" is how much text the model can take in. A longer one needs more memory. If a text does not fit, the error says so.
- "Runs on": "Processor only" is the safe start. "Graphics card, as much as fits" can be faster. It is not offered where the program cannot use one.
- The model answers one request at a time; the others wait.

## Update, go back, delete

When a newer version comes with an engine update, "Update" downloads it and puts it in use only after it has answered a test question. Until then the old one works. "Use the other version" goes back. "Delete" gives the disk space back; deleting the last model deletes the program too.

It does not run on a phone or on a Mac with an Intel processor.

See also [[models]], [[settings]] and [[molfar]].
