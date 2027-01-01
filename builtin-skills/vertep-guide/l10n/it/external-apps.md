<!-- source: f3dcb085e166 -->
# Accesso per app esterne

Un'altra app di IA sul tuo computer, come Claude Desktop o Claude Code, può leggere le tue schede personaggio da Molfar Vertep. Usalo quando vuoi discutere o controllare una scheda lì senza copiare i testi a mano. È spento finché non lo accendi. L'app legge e, se lo permetti, può chiederti una modifica; da sola non modifica nulla.

## Accenderlo

1. Apri Impostazioni e scegli **Server MCP**. Solo l'amministratore vede il blocco **Accesso per app esterne**.
2. Spunta **Consenti alle app esterne di leggere**.
3. Premi **Aggiungi app**, dalle un nome, scegli quanto dura l'accesso (1, 7, 30 o 90 giorni) e se può leggere anche i lorebook. Poi premi di nuovo **Aggiungi app**.
4. In **Configura**, copia il testo per la tua app. Per Claude Desktop aggiungilo al suo file di configurazione e riavvia Claude Desktop. Per Claude Code esegui il comando in un terminale.

Molfar Vertep deve essere in esecuzione mentre l'altra app legge. Funzionano sullo stesso computer; un telefono o un altro computer non possono usarlo.

## Cosa può leggere l'app

- L'elenco delle tue schede: nomi e tag.
- I campi di una scheda, pochi alla volta.
- Le voci dei lorebook, se l'hai consentito.

Non riceve mai chat, il libro del mondo proprio di una chat, la memoria, le abitudini, le chiavi API o i tuoi file.

## Lasciare che chieda una modifica

Sotto il nome dell'app c'è un interruttore a parte, **Può chiedere di modificare le carte**. È spento per ogni app finché non lo spunti. L'app può allora chiedere di modificare un campo di testo di una scheda alla volta, per esempio lo scenario. Nome, tag, saluti, lorebook, abitudini, l'Anima e le immagini restano fuori portata.

1. Quando un'app chiede, nella barra in alto compare il pulsante **Modifiche da rivedere**. Lo stesso elenco si apre dalle Impostazioni, **Server MCP**.
2. Leggi la modifica: le parole tolte sono barrate, quelle nuove sottolineate. I caratteri che non si vedono compaiono come codici, ad esempio U+200B. Leggila anche se l'hai chiesta tu: un'app può essere ingannata da un testo che ha letto.
3. Premi **Applica questa modifica**, **Rifiuta** o **Rifiuta e impedisci a questa app di chiedere**.

- Una richiesta aspetta 30 minuti e un'app può averne 3 in attesa. Chiudere Molfar Vertep le elimina.
- Se la scheda è cambiata dopo la richiesta, non viene scritto nulla e l'app deve chiedere di nuovo.
- **Annulla la modifica** rimette il vecchio testo per quasi un'ora dopo l'applicazione.

## Fermarlo

- **Rimuovi accesso** accanto al nome dell'app la ferma subito. Per ridare l'accesso, aggiungi di nuovo l'app.
- Togliere la spunta da **Consenti alle app esterne di leggere** mette in pausa tutte le app e tiene l'elenco.
- L'accesso finisce anche alla sua data.

La riga mostra quando l'app ha letto qualcosa l'ultima volta.

## Costo

Molfar Vertep non fa pagare nulla per questo e non chiama nessun modello. Ma ciò che legge l'altra app va al suo fornitore di modelli, che può fartelo pagare o scalarlo dal tuo piano.

> La direzione opposta, gli strumenti che chiama Molfar Vertep stesso, è l'elenco sopra questo blocco. Vedi [[settings]].
