<!-- source: cd84ae9fc9b0 -->
# Molfar, dein Agent

Molfar ist der KI-Agent, der in Molfar Vertep eingebaut ist. Alles hier sind einfache Dateien, und er bearbeitet diese Dateien für dich. Lies diese Seite, wenn du etwas an deinen Apps ändern willst und es nicht von Hand tun möchtest.

## Wo er lebt

Öffne die Zeile „Molfar“ auf der Startseite. Er bekommt einen eigenen Tab, die Agentenseite. Schreib in das Feld und drücke Enter zum Senden (auf dem Handy macht Enter eine neue Zeile, und die Pfeiltaste sendet). Tippe `/` für Befehle und Vorlagen oder `@`, um eine Datei oder eine Sache einer App zu nennen (einen Charakter, ein Lorebuch, ein Preset, eine Persona, eine Gruppe, eine Welt, einen Agent, einen Chat oder einen Chronicle-Eintrag), damit er genau das eine ansieht. Die Liste zeigt, was du nach `@` tippst, als ihre Suchzeile; die Chips darunter zeigen nur eine Art, oder nur Dateien.

Stop beendet einen Lauf sofort; die Antwort zeigt dann „Stopped“, sodass eine abgebrochene Antwort nie fertig aussieht. Eine Antwort, die nicht zustande kam, zeigt „Failed“ mit dem Grund; wurde noch nichts getan, sendet „Try again“ dieselbe Nachricht noch einmal. Hinweise und Fehler erscheinen oben rechts: Ein Hinweis verschwindet von selbst, ein Fehler bleibt, bis du ihn schließt, und „Show all“ öffnet einen langen vollständig.

Bei geöffneter App legt „Split“ Molfar nach links und die laufende App nach rechts, sodass du ihr beim Ändern zusiehst, während du fragst. Auf dem Handy ist er einfach ein weiterer Tab.

## Was er kann

Molfar kann viele Dateien auf einmal durchgehen, etwa alle Charakterkarten oder alle Einträge eines Lorebuchs. Frag zum Beispiel „Wie viele Karten haben keine Tags?“, „Welche Einträge sind ausgeschaltet?“ oder „Was unterscheidet diese beiden Bücher?“. Er rechnet die Antwort auf deinem Computer aus und schickt dem Modell nur die Zahl und ein kurzes Beispiel, deshalb bleiben solche Fragen günstig. Konnte eine Datei nicht gelesen werden, sagt er es, denn die Zahl lässt sie dann aus.

Er kann auch dasselbe Feld in mehreren Dateien in einem Schritt ändern. Jede Datei wird zuerst geprüft: Schlägt eine Prüfung fehl, wird nichts geschrieben. Ändert sich eine Datei, während er arbeitet, meldet er, welche Dateien geändert und welche nicht angerührt wurden.

- Eine App ändern: ihre Bildschirme, ihr Verhalten, ihre Farben, ihr Layout.
- Aus einer Vorlage eine neue App erstellen und sie dann mit dir ausbauen.
- Daten in Apps bearbeiten, zum Beispiel Charakterkarten und Lorebücher, auch sehr große.
- Plugins hinzufügen und Designs ändern.
- Bilder mit den Bildmodellen erzeugen, die du eingerichtet hast.
- Ein Bild ansehen: ein Screenshot, den du angehängt hast, oder eine Bilddatei im Arbeitsbereich. Wenn sein eigenes Modell nicht sehen kann, schaut das „Bildmodell“ aus „Verbindungen und Modelle“ und sagt es ihm.
- Notizen führen sowie Gedächtniseinträge und Skills vorschlagen.
- Wenn du Administrator bist, bei Konten und Servereinstellungen helfen. Jede solche Änderung wartet auf deine Zustimmung.

Er schaut, bevor er ändert, arbeitet in kleinen Schritten, prüft seine Arbeit und endet mit einem kurzen Bericht, was sich geändert hat und wie man es rückgängig macht. Während er arbeitet, nennt die Zeile über seiner Antwort in einfachen Worten den Schritt, an dem er gerade ist („Reading a file“, „Changing settings“), zählt die Schritte, wenn er fertig ist, und nennt einen Schritt, der fehlgeschlagen ist. Darunter bleibt die Liste der Schritte offen: Lese- und Suchschritte werden zu einer Zeile „Looked around“ zusammengefasst, sein Nachdenken zu einer Zeile „Reasoning“, und jede Änderung ist ein eigener Schritt mit ihrem Diff. „Steps / Master view“ oben in der Liste schaltet auf das rohe Protokoll um (der eigene Name jedes Tools, seine Argumente und wie lange es gedauert hat), mit einem Link zum Prompt im Inspector. Deine letzte Wahl gilt für jeden Chat.

## Sein Name, sein Bild und deine Farben

In Einstellungen > Molfar kannst du im Block „Name and portrait“ ihm einen anderen Namen geben und ihm dein eigenes Bild geben. Der Name erscheint überall in der App, in Benachrichtigungen und im Leitfaden, und er hört auf ihn. „Use the default name“ und „Use the default picture“ bringen Molfar zurück. Das Bild wird auf ein Quadrat zugeschnitten. Nur du kannst sie ändern: Er kann es nicht. In seinen festen Anweisungen kannst du `{{agent}}` schreiben, wo er seinen eigenen Namen sagen soll.

Um die Farben der Oberfläche zu ändern, öffne das Menü oben rechts und drücke unter Theme auf „New theme from this one“. Es speichert die Farben, die du jetzt siehst, als Datei `themes/<name>.json` und wechselt zu ihr. Bitte dann Assistant, sie zu ändern: Tippe @, wähle diese Datei und sag, was du willst, zum Beispiel „make the accent closer to maroon and the dark colours a little more blue“. Du siehst die Änderung, bevor du Apply drückst. Würde Assistant einen Farbnamen verwenden, den es nicht gibt, oder den Text schwer lesbar machen, korrigiert es sich zuerst selbst. Der Agent-Modus kann mit dem Skill „shell-theme“ auch ein Theme aus dem Nichts erstellen.

## Was er zuerst fragt

- **Große oder unklare Anfragen.** Bei einer neuen App oder einem großen Feature stellt er zuerst ein paar Fragen mit Optionen.
- **Geschützte Dateien.** Standardmäßig sind der Quellcode einer App und ihre Hauptseite geschützt, ebenso seine eigenen festen Anweisungen und die Datei mit den Modellparametern. Eine Karte fragt „Allow“ oder „Don't allow“, und die Antwort gilt nur für diese eine Anfrage. Die Liste bearbeitest du in Einstellungen, Molfar.
- **Kosten.** Vor einer großen Aufgabe, einer kostenpflichtigen Testgenerierung oder einem kostenpflichtigen Bild zeigt er eine Schätzung und wartet auf dein Ja. Sobald du einer großen Aufgabe zugestimmt hast, stellt ein schmaler Balken über dem Nachrichtenfeld das, was der Lauf ausgegeben hat, der Schätzung gegenüber („80% of the estimate · $0.40 of $0.50“), mit Review (jeder Schritt vollständig) und Stop. Ab 80 % wird er bernsteinfarben und meldet „Close to the estimate“, darüber „Over the estimate“. Er misst nur: Nichts stoppt von selbst, wenn die Schätzung aufgebraucht ist. Ändern kannst du das in Einstellungen, Molfar, Kostenprüfungen.
- **Shell-Befehle.** Je nach Modus, siehe unten.
- **Änderungen an den Daten einer App.** Eine App kann verlangen, dass Molfar fragt, bevor er über sie ihre Daten ändert; Roleplay tut das beim Anwenden oder Rückgängigmachen von Änderungen an einer Charakterkarte. Eine Karte zeigt die Frage der App, was sich ändern würde, und die zwei Schaltflächen der App („Apply“ und „Skip“, wenn die App keine anderen nennt), in jedem Modus, auch bei Works on its own. Nur bei Ja wird die Änderung gesendet; bei Nein wird nichts geschrieben, und er macht ohne sie weiter.

Ein Ja oder Nein zu einem Schritt, den er gleich machen will (eine geschützte Datei, ein Shell-Befehl, ein Gedächtniseintrag, Kosten), erscheint in diesem Schritt seiner Antwort, markiert mit „Waiting for you“, mit dem Befehl oder dem Diff, den Auswahlmöglichkeiten und „Skip and explain“, um Nein mit einer Begründung zu sagen, die er liest. Die Schrittliste öffnet sich von selbst, und eine Zeile über dem Nachrichtenfeld sagt, dass er wartet, mit „Show“, um zum Schritt zurückzuscrollen. Eine Frage, die er dir stellt (mit Optionen oder in deinen eigenen Worten), bleibt über dem Nachrichtenfeld.
- **Eine sehr lange Aufgabe.** Nach jeweils 150 Tool-Aufrufen fragt er, ob er weitermachen soll; „Stop“ lässt ihn berichten, was erledigt ist und was noch fehlt. Bei ausgeschalteten Kostenprüfungen fragt er nicht.

Er stoppt auch von selbst, wenn er sich im Kreis dreht: Derselbe Aufruf mit derselben Antwort wird ab dem fünften Mal abgelehnt, und nach vielen Ablehnungen endet der Lauf mit einer Zeile, die das sagt. Was er geändert hat, bleibt.

## Wie eine Nachricht läuft

Die Zeile über dem Nachrichtenfeld enthält alles, was bestimmt, wie deine nächste Nachricht läuft: wie viel Molfar tut, das Modell und sein Nachdenken sowie die Berechtigungen. Während er arbeitet, gilt eine Änderung dort für die nächste Nachricht. Als Agent liest er auch eine Nachricht, die du inzwischen sendest, nach seinem aktuellen Schritt. Eine schnelle Antwort und Assistant lesen keine: Deine Worte warten im Feld, bis die Antwort fertig ist.

- **Quick answer** (2 Modellaufrufe) ist die Auskunftstheke des Leitfadens: Frag, wie etwas in Molfar Vertep oder in einer installierten App funktioniert. Der erste Aufruf wählt die Seiten des Leitfadens aus, die die Frage beantworten, der zweite antwortet daraus, mit den Schritten. Keine Tools, keine Dateien, keine früheren Nachrichten, deshalb ist es günstig und schnell. Deckt der Leitfaden die Frage nicht ab, sagt die Antwort das und nennt die nächstliegenden Seiten. Bittest du darum, etwas in deinem Arbeitsbereich zu tun oder zu prüfen, sagt die Antwort, dass das Sache von Agent ist, und bietet „Ask again as Agent“ an. Eine schnelle Antwort ist mit „Quick answer“ markiert.
- **Assistant** arbeitet an bis zu 3 Dateien, die du mit @ auswählst: eine Karte, ein Lorebuch, ein Preset, einen Agent, eine Welt, einen Chat, einen Chronicle-Eintrag oder eine beliebige Textdatei. Er liest nur diese Dateien und deine Worte. Er antwortet entweder über sie (zum Beispiel fasst er einen Chat zusammen oder beurteilt eine Karte) oder ändert eine von ihnen, gezeigt als Diff mit „Apply“ und „Don't apply“; nichts wird geschrieben, bevor du Apply drückst. Ein Bild, das in einer Datei gespeichert ist, etwa das Porträt einer Karte, zählt nicht dazu, wie groß die Datei sein darf, und bleibt, wie es ist. Chats werden nur gelesen, nie geändert. In einem Chat, der nur plant, zeigt er die Änderung und schreibt nichts. Hat sich die Datei geändert, während die Karte offen war, wird nichts geschrieben, und die Antwort sagt das. Eine Anfrage, die zu groß für ihn ist, endet mit „Ask again as Agent“. Die Antwort ist mit „Assistant“ markiert und damit, wie sie geendet hat.
  Neben Assistant im Menü (darunter auf dem Handy) wählst du die meisten Aufrufe, die eine Nachricht machen darf: 1-2 (die Standardeinstellung), 2-3, 3-5 oder 5-7. Ein größeres Budget lässt eine lange Änderung in Schritten ablaufen, weiterhin mit einem Apply am Ende. Sind die Aufrufe zuerst aufgebraucht, bekommst du den bisher erledigten Teil zum Anwenden, und die Antwort sagt, dass du mehr Aufrufe wählen oder für den Rest erneut fragen sollst.
- **Agent** (viele Aufrufe) arbeitet in deinem Arbeitsbereich: Er liest, ändert und prüft Dateien, Apps und Einstellungen.

Die letzte Wahl bleibt für jeden Chat, bis du sie änderst.

In einem Projekt beginnt ein neuer Chat mit dem Modell und dem Nachdenken, die du zuletzt in diesem Projekt gewählt hast.

Neben dem Modell zeigt ein kleines Zeichen, wo es läuft: „On this machine“ (ein Modell auf deinem eigenen Computer oder in deinem Heimnetz) oder „Cloud“ (beim Anbieter, über das Internet). Sagt die Modellliste nicht, wo ein Modell läuft, steht dort „Not known“. Auf dem Handy steht dieselbe Zeile unten im Modellblatt.

Unter jeder Antwort sagt eine Zeile, was sie gebraucht hat, zum Beispiel „2 model calls · 6 tool calls · 12.0k tok“. Tippe darauf für die Details. Die Tokenzahlen stammen vom Anbieter selbst; wie sich die Eingabe auf Prompt, Werkzeuge, frühere Aufgaben und Werkzeugergebnisse verteilt, ist Molfars Schätzung. Hat der Anbieter keine Zahlen gemeldet, steht in der Zeile „usage not reported“ statt 0. Der Prompt-Inspektor markiert schnelle Antworten und Assistant-Anfragen und listet sie mit dem Chat auf, zu dem sie gehören.

## Modus

Die Berechtigungsauswahl in dieser Zeile (das Schild) entscheidet, was er ohne Rückfrage tun darf. Jeder Chat behält seine eigene Wahl; ein neuer Chat beginnt mit deiner letzten.

- **Works on its own** plant große Änderungen zuerst, bearbeitet dann und führt Befehle aus.
- **Asks before commands** überspringt den Planschritt und zeigt jeden Shell-Befehl zur Zustimmung.
- **Only plans** liest und plant nur und ändert nichts. Nach einem Plan wechselt „Apply proposal“ zu Works on its own und führt ihn aus.

## Rückgängig machen

Unter einer Antwort, die etwas geändert hat, siehst du eine Zeile wie „Changed 3 files · memory +1 · 2 questions“, mit „What changed“ (die Liste der Dateien, Gedächtniseinträge und Skills) und Undo. Undo fragt zuerst, setzt dann den Code jeder App auf den Stand vor diesem Lauf zurück und vergisst die Gedächtniseinträge, die der Lauf gespeichert hat. Deine Chats und Uploads bleiben. Ein Skill, den der Lauf gespeichert hat, ein Eintrag, der einen älteren ersetzt hat, oder ein Eintrag, den er entfernt hat („memory −1“), wird dort nicht rückgängig gemacht; ändere diese in Memory and skills. Die Projekteinstellungen einer App haben außerdem Checkpoints: gespeicherte Stände des App-Codes, die Molfar anlegt, bevor er die App ändert. Mit „Save checkpoint“ kannst du eigene hinzufügen, und Restore fragt zuerst. Jede Wiederherstellung wird selbst gespeichert und kann daher rückgängig gemacht werden.

## Gedächtnis und Skills

„Memory and skills“ steht im ⋯-Menü oben im Chat. Es öffnet sich als Karten: About you and everything, eine Karte pro Projekt mit Gedächtnis, Skills, My commands (deine eigenen Prompts aus dem Befehlsordner), Templates und der Prompt-Inspektor; eine Karte öffnet ihren Editor, und Back führt zurück zu den Karten. Das Suchfeld über den Karten durchsucht das gesamte Gedächtnis. Das Gedächtnis hält fest, was er zwischen Chats behält; er schlägt Einträge vor und speichert einen erst, wenn du zustimmst. Bittest du ihn, etwas zu vergessen, zeigt er den Eintrag mit „Remove“, „Later“ und „Keep“; nur „Remove“ löscht ihn. Skills sind kurze Anweisungen für eine Art von Aufgabe; „New skill“ schreibt einen, und „Improve with Molfar“ verfeinert ihn. Siehe [[projects-and-chats]] für die projektspezifischen.

### Der Posteingang

Die Glocke oben auf der Seite enthält, was auf dich wartet, mit einer Zahl, wenn etwas wartet. Eine Karte, die einen Gedächtniseintrag oder einen Skill vorschlägt, hat drei Antworten: „Save“, „Later“ und „Skip“. „Later“ lässt den Vorschlag im Posteingang liegen, ebenso eine Karte, die niemand beantwortet hat, und einen Vorschlag, den Molfar nach einer langen Aufgabe macht.

- Ein Gedächtniseintrag lässt sich vor dem Speichern bearbeiten. Ein Skill wird vollständig gezeigt, oder als Diff, wenn er einen vorhandenen Skill ändert, und so gespeichert, wie er gezeigt wird. Um ihn zu ändern, überspringe ihn und sag Molfar, was er korrigieren soll.
- „Skip“ wird gemerkt, damit Molfar denselben Vorschlag nicht erneut bringt. „Skip all“ leert die Liste.
- Ein Chat, der fertig wurde, während du in einem anderen Chat warst, wartet ebenfalls im Posteingang, mit „Open“ und „Dismiss“. Die Chatliste markiert ihn genauso.

## Gut zu wissen

- Kleine oder kostenlose Modelle: „Modus für kleine Modelle“ in Einstellungen, Molfar, sendet einen kürzeren Prompt.
- Der Prompt-Inspektor (⋯-Menü oben) zeigt, was dem Modell wirklich gesendet wurde. Seine Summe mit „≈“ ist die eigene Schätzung der Engine, eher hoch gerechnet; „in / out“ ist, was der Anbieter gezählt hat. Die Prompt-Vorschau von Roleplay zählt mit einer anderen Methode und zeigt daher für denselben Prompt eine niedrigere Zahl.
- Lange Chats lassen sich mit „Compact conversation“ oder `/compact` zu einer Zusammenfassung falten.
- Die hier verwendeten Wörter werden in [[glossary]] erklärt.
