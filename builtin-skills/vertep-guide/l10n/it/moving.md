<!-- source: d04a16b8f1c7 -->
# Porta le tue chat e gioca su un telefono

Quale strada scegliere quando vuoi le tue chat su un telefono, su un altro computer o in un'altra copia di Molfar Vertep. Le stesse domande si trovano nel menu account, in "Telefono e altri dispositivi".

## Quale strada mi serve?

| Cosa vuoi | Cosa fare |
|---|---|
| Giocare su un telefono, il computer resta acceso | Apri sul telefono il Molfar Vertep del computer. Non si sposta nulla. |
| Giocare su un telefono Android senza il computer | Installa l'app Android, poi usa la sincronizzazione. |
| Passare a un altro computer | Usa la sincronizzazione. |
| Passare da `Molfar-Vertep.bat` all'app desktop | L'app desktop apre le stesse chat. Non si sposta nulla. |
| Tenere una copia nel caso qualcosa si rompa | Esporta un file di backup. |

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

Al primo avvio l'app desktop trova la copia che avvii con `Molfar-Vertep.bat` e ti propone di aprire le sue chat. Non viene copiato nulla: entrambi i modi di avviarla lavorano con la stessa cartella. Avviala un modo alla volta.

Se hai scelto "Start empty", o la tua copia si trova altrove, premi con il tasto destro sull'icona accanto all'orologio e scegli "Folder with my chats…". Da lì puoi anche tornare alla cartella solita.

## Un file di backup

Impostazioni, "Backup", "Esporta profilo" crea un solo file. Contiene un profilo fino a 512 MB. Uno più grande, di solito per via di molte immagini, non entra: usa la sincronizzazione.

Vedi anche [[devices]], [[desktop-app]].
