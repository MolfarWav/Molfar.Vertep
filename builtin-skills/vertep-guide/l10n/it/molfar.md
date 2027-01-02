<!-- source: cd84ae9fc9b0 -->
# Molfar, il tuo agente

Molfar è l'agente AI integrato in Molfar Vertep. Qui tutto è fatto di semplici file, e lui modifica quei file per te. Leggi questa pagina se vuoi cambiare qualcosa nelle tue app e non vuoi farlo a mano.

## Dove vive

Apri la riga "Molfar" nella pagina iniziale. Ha una scheda tutta sua, la pagina dell'agente. Scrivi nella casella e premi Invio per inviare (su un telefono Invio va a capo e il pulsante con la freccia invia). Digita `/` per comandi e modelli, o `@` per nominare un file o una cosa di un'app (un personaggio, un lorebook, un preset, una persona, un gruppo, un mondo, un agente, una chat o un record di Chronicle) così guarda esattamente quello. L'elenco mostra ciò che digiti dopo `@` come sua riga di ricerca; i chip sotto mostrano solo un tipo, o solo file.

Stop interrompe subito un'esecuzione; quella risposta allora dice "Stopped", così una risposta troncata non sembra mai finita. Una risposta non riuscita dice "Failed" con il motivo; se non è stato ancora fatto nulla, "Try again" invia di nuovo lo stesso messaggio. Note ed errori compaiono in alto a destra: una nota sparisce da sola, un errore resta finché non lo chiudi, e "Show all" apre per intero un messaggio lungo.

Con un'app aperta, "Dividi" mette Molfar a sinistra e l'app dal vivo a destra, così la guardi cambiare mentre chiedi. Su un telefono è solo un'altra scheda.

## Cosa può fare

Molfar può lavorare su molti file insieme, per esempio tutte le schede dei personaggi o tutte le voci di un lorebook. Chiedi cose come “Quante schede non hanno tag?”, “Quali voci sono disattivate?” o “Che differenza c'è tra questi due libri?”. Calcola la risposta sul tuo computer e al modello manda solo il conteggio e un breve esempio, così queste domande costano poco. Se un file non si è potuto leggere, lo dice, perché in quel caso il conteggio lo lascia fuori.

Può anche cambiare lo stesso campo in più file in un solo passaggio. Prima controlla ogni file: se un controllo fallisce, non scrive nulla. Se un file cambia mentre lavora, riferisce quali file ha modificato e quali ha lasciato com'erano.

- Modificare un'app: le sue schermate, il comportamento, i colori, il layout.
- Creare una nuova app da una base, poi svilupparla con te.
- Modificare i dati dentro le app, per esempio schede dei personaggi e lorebook, anche molto grandi.
- Aggiungere plugin e cambiare temi.
- Generare immagini con i modelli di immagini che hai impostato.
- Guardare un'immagine: uno screenshot che hai allegato o un file immagine nel workspace. Se il suo modello non vede, il "Modello di visione" da "Connessioni e modelli" guarda e gli racconta.
- Tenere note, e proporre voci di memoria e competenze.
- Se sei l'amministratore, aiutare con account e impostazioni del server. Ogni modifica di questo tipo attende la tua approvazione.

Guarda prima di cambiare, lavora a piccoli passi, controlla il suo lavoro e chiude con un breve resoconto di cosa è cambiato e di come annullarlo. Mentre lavora, la riga sopra la sua risposta dice a parole semplici a che passaggio è ("Reading a file", "Changing settings"), alla fine conta i passaggi e nomina quello che non è riuscito. Sotto, l'elenco dei passaggi resta aperto: letture e ricerche si raccolgono in una sola riga "Looked around", il suo ragionamento in una sola riga "Reasoning", e ogni modifica è un passaggio a sé con il suo diff. "Steps / Master view" in cima all'elenco passa al log grezzo (il nome di ogni strumento, i suoi argomenti e quanto ci ha messo) con un link al prompt nell'Inspector. L'ultima scelta vale per tutte le chat.

## Il suo nome, la sua immagine e i tuoi colori

In Impostazioni > Molfar, il blocco "Name and portrait" ti lascia chiamarlo in un altro modo e dargli un'immagine tua. Il nome compare in tutta l'app, nelle notifiche e nella guida, e lui risponde a quel nome. "Use the default name" e "Use the default picture" riportano Molfar. L'immagine viene ritagliata in un quadrato. Solo tu puoi cambiarli: lui non può. Nelle sue istruzioni permanenti puoi scrivere `{{agent}}` dove deve dire il proprio nome.

Per cambiare i colori dell'interfaccia, apri il menu in alto a destra e premi "New theme from this one" sotto Theme. Salva i colori che vedi ora come file, `themes/<name>.json`, e passa a quello. Poi chiedi ad Assistant di cambiarli: digita @, scegli quel file e di' cosa vuoi, per esempio "make the accent closer to maroon and the dark colours a little more blue". Vedi la modifica prima di premere Apply. Se Assistant userebbe un nome di colore che non esiste, o renderebbe il testo difficile da leggere, si corregge prima. Anche la modalità Agent può creare un tema da zero, con la competenza "shell-theme".

## Cosa chiede prima

- **Richieste grandi o poco chiare.** Per una nuova app o una funzione grande fa prima alcune domande con opzioni.
- **File protetti.** Per impostazione predefinita sono protetti i file sorgente di un'app e la sua pagina principale, e anche le sue istruzioni permanenti e il file dei parametri del modello. Una scheda chiede "Allow" o "Don't allow", e la risposta vale solo per quella richiesta. L'elenco si modifica in Impostazioni, Molfar.
- **Costi.** Prima di un compito grande, di una generazione di prova a pagamento o di un'immagine a pagamento, mostra una stima e aspetta il tuo sì. Quando dai il via a un compito grande, una barra sottile sopra la casella del messaggio confronta quanto ha speso l'esecuzione con quella stima ("80% of the estimate · $0.40 of $0.50"), con Review (ogni passaggio per intero) e Stop. Dall'80% diventa color ambra e dice "Close to the estimate", oltre la stima "Over the estimate". Misura soltanto: nulla si ferma da solo quando la stima si esaurisce. Puoi cambiarlo in Impostazioni, Molfar, Controlli dei costi.
- **Comandi della shell.** Dipende dalla modalità, vedi sotto.
- **Modifiche ai dati di un’app.** Un’app può chiedere che Molfar domandi prima di cambiare i suoi dati tramite essa; Roleplay lo fa quando applica o annulla modifiche a una scheda personaggio. Una scheda mostra la domanda dell’app, cosa cambierebbe e i due pulsanti dell’app ("Apply" e "Skip", se l’app non ne indica altri), in ogni modalità, anche Works on its own. Solo un sì invia la modifica; con un no non viene scritto nulla e lui prosegue senza.

Un sì o un no su un passaggio che sta per fare (un file protetto, un comando della shell, una voce di memoria, un costo) compare dentro quel passaggio nella sua risposta, segnato "Waiting for you", con il comando o il diff, le scelte e "Skip and explain" per dire di no con un motivo che lui legge. L'elenco dei passaggi si apre da solo, e una riga sopra la casella del messaggio dice che sta aspettando, con "Show" per tornare al passaggio. Una domanda che ti fa (con opzioni o a parole tue) resta sopra la casella del messaggio.
- **Un compito molto lungo.** Ogni 150 chiamate agli strumenti chiede se andare avanti; "Stop" gli fa riferire cosa è fatto e cosa resta. Con i controlli dei costi disattivati non lo chiede.

Si ferma anche da solo quando gira in tondo: la stessa chiamata con la stessa risposta viene rifiutata dalla quinta volta, e dopo molti rifiuti l'esecuzione finisce con una riga che lo dice. Quello che ha cambiato resta.

## Come viene eseguito un messaggio

La riga sopra la casella del messaggio contiene tutto ciò che decide come verrà eseguito il prossimo messaggio: quanto fa Molfar, il modello e il suo ragionamento, e i permessi. Mentre lavora, una modifica lì vale per il messaggio successivo. Come Agent legge anche un messaggio che invii nel frattempo, dopo il passaggio in corso. Una risposta rapida e Assistant non ne leggono: le tue parole aspettano nella casella finché la risposta non è pronta.

- **Quick answer** (2 chiamate al modello) è lo sportello informazioni della guida: chiedi come funziona qualcosa in Molfar Vertep o in un'app installata. La prima chiamata sceglie le pagine della guida che rispondono alla domanda, la seconda risponde partendo da quelle, con i passaggi. Niente strumenti, niente file, niente messaggi precedenti, quindi è economica e veloce. Quando la guida non copre la domanda, la risposta lo dice e indica le pagine più vicine. Se le chiedi di fare o controllare qualcosa nel tuo spazio di lavoro, la risposta dice che è un lavoro per Agent e offre "Ask again as Agent". Una risposta rapida è segnata "Quick answer".
- **Assistant** lavora su un massimo di 3 file che scegli con @: una scheda, un lorebook, un preset, un agente, un mondo, una chat, un record di Chronicle o qualsiasi file di testo. Legge solo quei file e le tue parole. O risponde su di essi (per esempio riassume una chat o giudica una scheda) o modifica uno di essi, mostrato come diff con "Apply" e "Don't apply"; nulla viene scritto prima che premi Apply. Un'immagine conservata dentro un file, come il ritratto di una scheda, non conta ai fini di quanto può essere grande il file e resta com'è. Le chat vengono solo lette, mai modificate. In una chat che solo pianifica mostra la modifica e non scrive nulla. Se il file è cambiato mentre la scheda era aperta, non viene scritto nulla e la risposta lo dice. Una richiesta troppo grande per esso finisce con "Ask again as Agent". La risposta è segnata "Assistant" con il modo in cui è finita.
  Accanto ad Assistant nel menu (sotto di esso su un telefono) scegli il massimo di chiamate che un messaggio può fare: 1-2 (il valore predefinito), 2-3, 3-5 o 5-7. Un budget più grande lascia che una modifica lunga proceda a passi, sempre con un Apply alla fine. Se le chiamate finiscono prima, ottieni la parte fatta fino a quel momento da applicare, e la risposta dice di scegliere più chiamate o chiedere di nuovo per il resto.
- **Agent** (molte chiamate) lavora nel tuo spazio di lavoro: legge, modifica e controlla file, app e impostazioni.

L'ultima scelta resta per tutte le chat finché non la cambi.

In un progetto, una nuova chat parte con il modello e il ragionamento che hai scelto per ultimi in quel progetto.

Accanto al modello, un piccolo segno dice dove gira: "On this machine" (un modello sul tuo computer o sulla tua rete di casa) o "Cloud" (presso il provider, via internet). Se l'elenco dei modelli non dice dove gira un modello, c'è scritto "Not known". Su un telefono la stessa riga è in fondo al pannello del modello.

Sotto ogni risposta, una riga dice quanto è servito, per esempio "2 model calls · 6 tool calls · 12.0k tok". Toccala per i dettagli. I conteggi dei token sono quelli del provider; come l'input si divide tra prompt, strumenti, compiti precedenti e risultati degli strumenti è una stima di Molfar. Se il provider non ha riportato conteggi, la riga dice "usage not reported" invece di 0. L'ispettore del prompt segna le risposte rapide e le richieste di Assistant, e le elenca con la chat a cui appartengono.

## Modalità

Il selettore dei permessi in quella riga (lo scudo) decide cosa può fare senza chiedere. Ogni chat tiene la sua scelta; una nuova chat parte con la tua ultima.

- **Works on its own** prima pianifica i cambiamenti grandi, poi modifica ed esegue comandi.
- **Asks before commands** salta il piano e ti mostra ogni comando della shell per il tuo sì.
- **Only plans** legge e pianifica soltanto, e non cambia nulla. Dopo un piano, "Apply proposal" passa a Works on its own e lo mette in pratica.

## Come annullare

Sotto una risposta che ha cambiato qualcosa vedi una riga, per esempio "Changed 3 files · memory +1 · 2 questions", con "What changed" (l'elenco di file, voci di memoria e competenze) e Undo. Undo chiede prima, poi rimette il codice di ogni app com'era prima di quell'esecuzione e dimentica le voci di memoria che l'esecuzione ha salvato. Le tue chat e i tuoi caricamenti restano. Una competenza salvata dall'esecuzione, una voce che ne ha sostituita una più vecchia, o una voce che ha rimosso ("memory −1") non viene annullata lì; cambiale in Memory and skills. Le impostazioni del progetto di un'app hanno anche i Checkpoints: punti salvati del codice dell'app, che Molfar crea prima di modificare l'app. Puoi aggiungerne di tuoi con "Save checkpoint", e Restore chiede prima. Ogni ripristino viene a sua volta salvato, quindi si può annullare.

## Memoria e competenze

"Memory and skills" è nel menu ⋯ in cima alla chat. Si apre come schede: About you and everything, una scheda per ogni progetto che ha memoria, Skills, My commands (i tuoi prompt dalla cartella dei comandi), Templates e l'ispettore del prompt; una scheda apre il suo editor, e Back torna alle schede. La casella di ricerca sopra le schede cerca in tutta la memoria. La memoria contiene ciò che conserva tra una chat e l'altra; propone le voci e ne salva una solo quando sei d'accordo. Chiedigli di dimenticare qualcosa e ti mostra la voce con "Remove", "Later" e "Keep"; solo "Remove" la elimina. Le competenze sono brevi istruzioni per un tipo di lavoro; "New skill" ne scrive una e "Improve with Molfar" la rifinisce. Vedi [[projects-and-chats]] per quelle specifiche di un progetto.

### L'Inbox

La campanella in cima alla pagina raccoglie ciò che ti aspetta, con un numero quando c'è qualcosa. Una scheda che propone una voce di memoria o una competenza ha tre risposte: "Save", "Later" e "Skip". "Later" lascia la proposta nell'Inbox, e lo stesso vale per una scheda a cui nessuno ha risposto e per un suggerimento che Molfar fa dopo un compito lungo.

- Una voce di memoria si può modificare prima di salvarla. Una competenza viene mostrata per intero, o come diff quando cambia una competenza che hai già, e viene salvata così come è mostrata. Per cambiarla, saltala e di' a Molfar cosa correggere.
- "Skip" viene ricordato, così Molfar non ripropone la stessa cosa. "Skip all" svuota l'elenco.
- Anche una chat che è finita mentre eri in un'altra chat aspetta nell'Inbox, con "Open" e "Dismiss". L'elenco delle chat la segna allo stesso modo.

## Buono a sapersi

- Modelli piccoli o gratuiti: con la "Modalità modello piccolo" (Impostazioni, Molfar) Molfar invia un prompt più corto.
- L'ispettore del prompt (menu ⋯ in alto) mostra cosa è stato davvero inviato al modello. Il suo totale con "≈" è la stima del motore stesso, calcolata per eccesso; "in / out" è ciò che ha contato il provider. L'anteprima del prompt di Roleplay conta con un altro metodo, quindi mostra un numero più basso per lo stesso prompt.
- Le chat lunghe si possono riassumere con "Compact conversation" o `/compact`.
- Le parole usate qui sono spiegate nel [[glossary]].
