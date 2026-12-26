<!-- source: ffcd17a35ea9 -->
# Porta le tue chat e gioca su un telefono

Quale strada scegliere quando vuoi le tue chat su un telefono, su un altro computer o in un'altra copia di Molfar Vertep. Le stesse domande si trovano nel menu account, in "Telefono e altri dispositivi".

## Quale strada mi serve?

- **Giocare su un telefono, il computer resta acceso:** Apri sul telefono il Molfar Vertep del computer. Non si sposta nulla.
- **Giocare su un telefono Android senza il computer:** Installa l'app Android, poi usa la sincronizzazione.
- **Passare a un altro computer:** Usa la sincronizzazione.
- **Passare da `Molfar-Vertep.bat` all'app desktop:** L'app desktop sposta le tue chat dentro di sé.
- **Tenere una copia nel caso qualcosa si rompa:** Esporta un file di backup.

## Su un telefono, mentre il computer è acceso

1. Sul computer, apri Impostazioni, "Server" e attiva "Consenti altri dispositivi della mia rete". Compare un codice QR.
2. Punta la fotocamera del telefono sul codice. I due devono essere sulla stessa Wi-Fi.
3. Accedi con lo stesso nome e la stessa password.

Queste sono le stesse chat, quindi quello che scrivi sul telefono si trova subito sul computer. Funziona anche su un iPhone. Quando il computer dorme o Molfar Vertep è spento, il telefono non riesce a raggiungerlo.

## Su un telefono Android, senza il computer

1. Sul telefono, installa l'app Android: il file `.apk` nella pagina dei rilasci su GitHub. Crea un account al suo interno.
2. Sul computer, apri "Sincronizza dispositivi" nel menu account, accedi con Google e premi "Invia".
3. Sul telefono, apri "Sincronizza dispositivi", accedi con lo stesso account Google e premi "Ricevi".

Da quel momento premi "Invia" dove ti fermi e "Ricevi" dove riprendi. Per iPhone non esiste un'app.

## Su un altro computer, o un'altra copia su questo

1. Nella vecchia copia, apri "Sincronizza dispositivi" e accedi con Google. Senza Google, scegli una cartella che entrambe le copie possono aprire: una chiavetta USB o una cartella condivisa.
2. Per prendere anche le tue chiavi API, attivale sotto "Cosa viaggia" e imposta una frase segreta. Altrimenti reinserisci le chiave a mano.
3. Premi "Invia" e aspetta che finisca.
4. Nella nuova copia, crea un account e apri "Ho già le chat da qualche altra parte" nella schermata di benvenuto. Collega lo stesso account Google o la stessa cartella e premi "Ricevi".

Fai il punto 4 prima di installare app nella nuova copia: così non ti chiede nulla. Se ti chiede quale versione tenere, scegli "Prendi quella sincronizzata". La vecchia copia tiene tutto. Dopo il trasferimento ogni copia ha le sue nuove chat finché non sincronizzi di nuovo.

## Da Molfar-Vertep.bat all'app desktop

Al primo avvio l'app desktop trova la copia che avvii con `Molfar-Vertep.bat` e ti propone di spostarne le chat. Prima ferma quella copia, poi scegli «Move my chats». Il tuo account, le chat, i personaggi, le app, le impostazioni e le chiavi passano nell'app. Vanno nella cartella che hai scelto quando hai installato l'app. Se quella cartella si trova sullo stesso disco della vecchia copia, serve qualche secondo; su un altro disco possono servire alcuni minuti.

L'app controlla ogni file e apre le chat nel nuovo posto. Solo allora svuota il vecchio. Se si trovava su un altro disco, la vecchia copia finisce nel Cestino come cartella chiamata «Molfar Vertep old chats». Svuota il cestino quando vedi che c'è tutto. Se qualcosa va storto lungo la strada, le tue chat restano dove erano.

Dopo lo spostamento `Molfar-Vertep.bat` apre queste stesse chat. Una versione più vecchia, finché non si aggiorna, mostra un Molfar Vertep vuoto.

Se hai scelto «Start empty», o la tua copia si trova altrove, premi con il tasto destro sull'icona accanto all'orologio e scegli «Move chats here from another copy…». Le chat che l'app ha già non vengono mescolate con le nuove: vengono messe da parte in una cartella separata, e l'app ti mostra dove. La stessa voce del menu le riprende indietro.

## Un file di backup

Impostazioni, "Backup", "Esporta profilo" crea un solo file. Contiene un profilo fino a 512 MB. Uno più grande, di solito per via di molte immagini, non entra: usa la sincronizzazione.

Vedi anche [[devices]], [[desktop-app]].
