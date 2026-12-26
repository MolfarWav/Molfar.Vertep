<!-- source: afd7b7a26dbf -->
# Geräte, Synchronisierung und Backups

So benutzt du Molfar Vertep auf einem Handy, trägst deine Geschichten zwischen Geräten mit dir, installierst es wie eine App und ziehst auf einen neuen Computer um. Nicht sicher, was davon du brauchst? Beginne mit [[moving]].

## Vom Handy aus öffnen

Unter Einstellungen, Server erlaubt „Andere Geräte in meinem Netzwerk erlauben“ einem Handy oder einem anderen Computer im selben Netzwerk, Molfar Vertep zu öffnen. Ein QR-Code zeigt die Adresse; scanne ihn mit der Handykamera. Jedes Konto braucht weiterhin sein Passwort. Handys erlauben Mikrofon und Installation als App nur über HTTPS; dafür schaltest du im selben Abschnitt „HTTPS verwenden“ ein. Diese Abschnitte sind für den Administrator sichtbar.

## Als App installieren

„App installieren“ im Kontomenü legt Molfar Vertep auf deinen Home-Bildschirm oder in die App-Liste deines Computers. Es öffnet sich dann in einem eigenen Fenster, ohne die Leiste des Browsers, aber der Browser läuft darunter weiter. Auf einem Computer gibt es auch ein Programm, das keinen Browser braucht: [[desktop-app]]. Auf einem iPhone zeigt es, wo Safari es ablegt: Teilen, dann „Zum Home-Bildschirm“. Ein Handy, das deinen Computer unter einer http-Adresse öffnet, braucht zuerst https; der Dialog erklärt, wie. Eine offene App hat außerdem „Vollbild“ – das öffnet sie in einem eigenen Browser-Tab, den du installieren kannst.

## Synchronisierung

„Geräte synchronisieren“ im Kontomenü oder Einstellungen, Synchronisierung. Melde dich auf jedem Gerät einmal mit Google an. Wenn du aufhörst zu spielen, drücke „Hochladen“; auf dem anderen Gerät drücke „Übernehmen“ und spiele weiter. Nach dem ersten Mal reist nur noch, was sich geändert hat. Welches Embedding-Modell ein Gerät verwendet (Einstellungen, Gedächtnis), wird nicht synchronisiert: Jedes Gerät behält seine eigene Wahl.

- Du wählst, was reist: Apps und ihre Daten, Molfars Chats und Projekte, Bilder, Ton und Video sowie API-Schlüssel mit MCP-Einstellungen. Schlüssel reisen nur, wenn du sie einschaltest, gesperrt mit einer Passphrase, die du auf jedem Gerät eingibst.
- Wurde dasselbe auf beiden Geräten geändert, wählst du, welche Version du behalten willst. Die Liste ist nach App sortiert (Roleplay, Social, Molfar und die eigenen Einstellungen der Engine) und darunter in geschlossene Ordner: Chats, Presets, Lorebooks, World und so weiter. „Meine“ oder „Synchronisiert“ auf einem Ordner beantwortet alles darin; öffne einen Ordner, um einzeln zu antworten. „Meine behalten“ und „Die synchronisierte nehmen“ oben beantworten alles auf einmal. Die Version, die du nicht behältst, wird 30 Tage gespeichert.
- Ein Roleplay-Chat ist eine Entscheidung. Sein World, Dashboard und Gedächtnis gehen mit ihm, und die Zeile unter dem Chat sagt, was die Entscheidung abdeckt. So landest du nie mit den Nachrichten vom einen Gerät und dem World vom anderen.
- Der Code einer App bleibt immer ganz. Hast du eine App auf zwei Geräten auf verschiedene Versionen aktualisiert, bleibt ohne Frage die neuere. Wurde ihr Code auf einem davon von Hand bearbeitet, gibt es eine Frage unter „App-Code“, und sie nennt beide Versionen. Aktualisiere dafür Molfar Vertep auf jedem Gerät: Hat das andere Gerät mit einer älteren Engine hochgeladen, kommt die Frage ebenfalls; nimm dann die neuere Version.
- Dateien, die Roleplay und Social für sich selbst schreiben (Zähler, Timer, Listen, die sie neu aufbauen), werden nicht abgefragt. Die neuere Version gewinnt, und die Liste sagt, wie viele so geklärt wurden.
- Es gibt auch eine Option „Ordner“ für einen synchronisierten Ordner (Syncthing, Google Drive für Desktop) oder einen USB-Stick.

## Backup

Einstellungen, Backup exportiert dein ganzes Profil: Apps mit ihren Daten, Molfars Gedächtnis und Chats. Drücke „Profil exportieren“. Mit einem Passwort nimmst du deine API-Schlüssel verschlüsselt mit; ohne eines enthält das Backup keine Schlüssel, und du gibst sie erneut ein. Der Import zeigt zuerst, was darin steckt. Wenn du „Mein Profil ersetzen“ drückst, wird dein aktuelles Profil gesichert, bevor es ersetzt wird.

Eine Backup-Datei fasst ein Profil von bis zu 512 MB. Für ein größeres Profil – und um oft zwischen Geräten zu wechseln – benutze die Synchronisierung.

## Nur eine App

Die Details einer App auf der Startseite haben „App exportieren“ – das erstellt eine Sicherungsdatei nur dieser App. „App importieren“ holt eine solche Datei herein. Siehe [[apps]].

Siehe auch [[settings]].
