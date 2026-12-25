<!-- source: d04a16b8f1c7 -->
# Nimm deine Chats mit und spiel auf dem Handy

Welcher Weg der richtige ist, wenn du deine Chats auf einem Handy, auf einem anderen Computer oder in einer anderen Kopie von Molfar Vertep nutzen willst. Dieselben Fragen findest du im Kontomenü unter „Handy und andere Geräte“.

## Welchen Weg brauche ich?

| Was du willst | Was du tust |
|---|---|
| Auf dem Handy spielen, der Computer bleibt an | Öffne das Molfar Vertep des Computers auf dem Handy. Nichts wird verschoben. |
| Auf einem Android-Handy spielen, ohne den Computer | Installiere die Android-App und nutze dann die Synchronisierung. |
| Auf einen anderen Computer umziehen | Nutze die Synchronisierung. |
| Von `Molfar-Vertep.bat` zur Desktop-App wechseln | Die Desktop-App öffnet dieselben Chats. Nichts wird verschoben. |
| Eine Kopie für den Fall, dass etwas kaputtgeht | Exportiere eine Backup-Datei. |

## Auf dem Handy, solange der Computer an ist

1. Öffne auf dem Computer die Einstellungen, „Server“, und schalte „Andere Geräte in meinem Netzwerk erlauben“ ein. Ein QR-Code erscheint.
2. Halte die Handykamera auf den Code. Beide müssen im selben Wi-Fi sein.
3. Melde dich mit demselben Namen und Passwort an.

Das sind dieselben Chats: Was du auf dem Handy schreibst, ist sofort auf dem Computer. Das geht auch auf einem iPhone. Wenn der Computer schläft oder Molfar Vertep beendet ist, kommt das Handy nicht mehr heran.

## Auf einem Android-Handy, ohne den Computer

1. Installiere auf dem Handy die Android-App: die Datei `.apk` auf der Seite mit den Veröffentlichungen auf GitHub. Lege darin ein Konto an.
2. Öffne auf dem Computer „Geräte synchronisieren“ im Kontomenü, melde dich mit Google an und drücke „Hochladen“.
3. Öffne auf dem Handy „Geräte synchronisieren“, melde dich mit demselben Google-Konto an und drücke „Übernehmen“.

Von da an drücke „Hochladen“, wo du aufhörst, und „Übernehmen“, wo du weitermachst. Für das iPhone gibt es keine App.

## Auf einen anderen Computer oder eine andere Kopie auf diesem

1. Öffne in der alten Kopie „Geräte synchronisieren“ und melde dich mit Google an. Ohne Google wähle einen Ordner, den beide Kopien öffnen können: einen USB-Stick oder einen freigegebenen Ordner.
2. Um auch deine API-Schlüssel mitzunehmen, schalte sie unter „Was übertragen wird“ ein und lege eine Passphrase fest. Sonst gibst du die Schlüssel wieder neu ein.
3. Drücke „Hochladen“ und warte, bis es fertig ist.
4. Lege in der neuen Kopie ein Konto an und öffne auf dem Willkommensbild „Ich habe meine Chats schon irgendwo anders“. Verbinde dasselbe Google-Konto oder denselben Ordner und drücke „Übernehmen“.

Mache Schritt 4, bevor du Apps in der neuen Kopie installierst: Dann fragt es dich nach nichts. Falls es fragt, welche Version bleiben soll, wähle „Die synchronisierte übernehmen“. Die alte Kopie behält alles. Nach dem Umzug hat jede Kopie ihre eigenen neuen Chats, bis du wieder synchronisierst.

## Von Molfar-Vertep.bat zur Desktop-App

Beim ersten Start findet die Desktop-App die Kopie, die du mit `Molfar-Vertep.bat` startest, und bietet an, deren Chats zu öffnen. Nichts wird kopiert: Beide Startwege arbeiten dann mit demselben Ordner. Starte immer nur auf eine Weise zur gleichen Zeit.

Hast du „Start empty“ gewählt oder liegt deine Kopie woanders, klicke mit der rechten Maustaste auf das Symbol neben der Uhr und wähle „Folder with my chats…“. Dort kannst du auch wieder zum üblichen Ordner zurückkehren.

## Eine Backup-Datei

Einstellungen, „Backup“, „Profil exportieren“ erstellt eine Datei. Sie fasst ein Profil von bis zu 512 MB. Ein größeres, meist wegen vieler Bilder, passt nicht: nutze die Synchronisierung.

Siehe auch [[devices]], [[desktop-app]].
