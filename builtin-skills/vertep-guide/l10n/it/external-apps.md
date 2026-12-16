<!-- source: d968d4067553 -->
# Accesso per app esterne

Un'altra app di IA sul tuo computer, come Claude Desktop o Claude Code, può leggere le tue schede personaggio da Molfar Vertep. Usalo quando vuoi discutere o controllare una scheda lì senza copiare i testi a mano. È spento finché non lo accendi, e legge soltanto.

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

Non può cambiare nulla. Non riceve mai chat, il libro del mondo proprio di una chat, la memoria, le abitudini, le chiavi API o i tuoi file.

## Fermarlo

- **Rimuovi accesso** accanto al nome dell'app la ferma subito. Per ridare l'accesso, aggiungi di nuovo l'app.
- Togliere la spunta da **Consenti alle app esterne di leggere** mette in pausa tutte le app e tiene l'elenco.
- L'accesso finisce anche alla sua data.

La riga mostra quando l'app ha letto qualcosa l'ultima volta.

## Costo

Molfar Vertep non fa pagare nulla per questo e non chiama nessun modello. Ma ciò che legge l'altra app va al suo fornitore di modelli, che può fartelo pagare o scalarlo dal tuo piano.

> La direzione opposta, gli strumenti che chiama Molfar Vertep stesso, è l'elenco sopra questo blocco. Vedi [[settings]].
