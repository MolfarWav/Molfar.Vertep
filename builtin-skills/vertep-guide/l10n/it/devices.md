<!-- source: afd7b7a26dbf -->
# Dispositivi, sincronizzazione e backup

Come usare Molfar Vertep su un telefono, portare con te le tue storie tra i dispositivi, installarlo come un'app e passare a un nuovo computer. Non sei sicuro di quale di queste cose ti serva? Inizia da [[moving]].

## Aprirlo da un telefono

In Impostazioni, Server, "Consenti altri dispositivi della mia rete" permette a un telefono o a un altro computer sulla stessa rete di aprire Molfar Vertep. Un codice QR mostra l'indirizzo; scansionalo con la fotocamera del telefono. Ogni account richiede comunque la sua password. I telefoni consentono il microfono e l'installazione come app solo tramite HTTPS, quindi per questi attivi "Usa HTTPS" nella stessa sezione. Queste sezioni sono visibili all'amministratore.

## Installalo come un'app

"Installa app" nel menu account mette Molfar Vertep nella schermata Home o nell'elenco delle app del computer. Si apre quindi in una finestra propria, senza la barra del browser, ma il browser continua a essere in esecuzione sotto. Su un computer c'è anche un programma che non richiede un browser: [[desktop-app]]. Su un iPhone mostra dove Safari lo conserva: Condividi, poi Aggiungi alla schermata Home. Un telefono che apre il tuo computer da un indirizzo http ha prima bisogno di https, e la finestra spiega come fare. Un'app aperta ha anche "Schermo intero", che la apre nella propria scheda del browser che puoi installare.

## Sincronizzazione

"Sincronizza dispositivi" nel menu account, o Impostazioni, Sincronizzazione. Accedi con Google una volta su ogni dispositivo. Quando smetti di giocare, premi "Invia"; sull'altro dispositivo premi "Ricevi" e continua. Dopo la prima volta viaggia solo ciò che è cambiato. Quale modello di embedding usa un dispositivo (Impostazioni, Memoria) non viene sincronizzato: ogni dispositivo conserva la propria scelta.

- Scegli tu cosa viaggia: app e i loro dati, chat e progetti di Molfar, immagini, audio e video, e chiavi API con impostazioni MCP. Le chiavi viaggiano solo se le attivi, protette da una passphrase che digiti su ogni dispositivo.
- Se la stessa cosa è cambiata su entrambi i dispositivi, scegli quale versione tenere. L'elenco è ordinato per app (Roleplay, Social, Molfar e le impostazioni proprie del motore), e sotto ciascuna in cartelle chiuse: Chat, Preset, Lorebook, World e così via. "Mia" o "Sincronizzata" su una cartella risponde per tutto ciò che contiene; apri una cartella per rispondere uno per uno. "Tieni la mia" e "Prendi quella sincronizzata" in alto rispondono a tutto in una volta. La versione che non tieni viene salvata per 30 giorni.
- Una chat di Roleplay è una sola scelta. Il suo World, la Dashboard e la memoria vanno con essa, e la riga sotto la chat dice quale di essi copre la scelta. Così non ti ritrovi mai con i messaggi di un dispositivo e il World dell'altro.
- Il codice di un'app resta sempre intero. Se hai aggiornato un'app a versioni diverse su due dispositivi, viene tenuta la più recente senza chiedere. Se il suo codice è stato modificato a mano su uno dei due, c'è una sola domanda sotto "Codice dell'app", e nomina entrambe le versioni. Per questo aggiorna Molfar Vertep su ogni dispositivo: se l'altro ha inviato i dati con un motore più vecchio, vedrai comunque la domanda; scegli allora la versione più recente.
- I file che Roleplay e Social scrivono per sé (contatori, timer, elenchi che ricostruiscono) non vengono chiesti. Vince la versione più recente, e l'elenco dice quanti sono stati risolti così.
- C'è anche un'opzione "Cartella" per una cartella sincronizzata (Syncthing, Google Drive per desktop) o una chiavetta USB.

## Backup

Impostazioni, Backup esporta il tuo intero profilo: app con i loro dati, memoria e chat di Molfar. Premi "Esporta profilo". Aggiungi una password per includere le tue chiavi API, cifrate; senza una, il backup non contiene chiavi e le inserisci di nuovo. L'importazione prima mostra cosa c'è dentro. Quando premi "Sostituisci il mio profilo", il tuo profilo attuale viene salvato prima di essere sostituito.

Un file di Backup contiene un profilo di fino a 512 MB. Per uno più grande, e per spostarti spesso avanti e indietro, usa la Sincronizzazione.

## Una sola app

I dettagli di un'app nella pagina iniziale hanno "Esporta app", che crea un file di backup di solo quell'app. "Importa app" importa tale file. Vedi [[apps]].

Vedi anche [[settings]].
