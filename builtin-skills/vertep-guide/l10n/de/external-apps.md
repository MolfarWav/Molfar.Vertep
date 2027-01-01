<!-- source: f3dcb085e166 -->
# Zugriff für externe Apps

Eine andere KI-App auf deinem Computer, etwa Claude Desktop oder Claude Code, kann deine Charakterkarten aus Molfar Vertep lesen. Nutze das, wenn du eine Karte dort besprechen oder prüfen willst, ohne Texte von Hand zu kopieren. Es ist aus, bis du es einschaltest. Die App liest und darf, wenn du es erlaubst, um eine Änderung bitten; von selbst ändert sie nichts.

## Einschalten

1. Öffne die Einstellungen und wähle **MCP-Server**. Nur der Administrator sieht den Block **Zugriff für externe Apps**.
2. Hake **Externen Apps das Lesen erlauben** an.
3. Drücke **App hinzufügen**, gib ihr einen Namen, wähle, wie lange der Zugriff gilt (1, 7, 30 oder 90 Tage) und ob sie auch Lorebooks lesen darf. Drücke dann noch einmal **App hinzufügen**.
4. Kopiere unter **Einrichtung** den Text für deine App. Für Claude Desktop füge ihn in dessen Konfigurationsdatei ein und starte Claude Desktop neu. Für Claude Code führe den Befehl in einem Terminal aus.

Molfar Vertep muss laufen, während die andere App liest. Beide laufen auf demselben Computer; ein Handy oder ein anderer Computer kann das nicht nutzen.

## Was die App lesen kann

- Die Liste deiner Karten: Namen und Tags.
- Die Felder einer Karte, jeweils ein paar.
- Einträge der Lorebooks, wenn du sie erlaubt hast.

Sie bekommt nie Chats, das eigene Weltbuch eines Chats, Gedächtnis, Gewohnheiten, API-Schlüssel oder deine Dateien.

## Um eine Änderung bitten lassen

Unter dem Namen der App steht ein eigener Schalter, **Darf um Änderungen an Karten bitten**. Er ist für jede App aus, bis du ihn anhakst. Dann darf die App darum bitten, jeweils ein Textfeld einer Karte zu ändern, zum Beispiel das Szenario. Name, Tags, Begrüßungen, Lorebooks, Gewohnheiten, die Seele und Bilder bleiben außer Reichweite.

1. Wenn eine App fragt, erscheint oben in der Leiste der Knopf **Änderungen zur Prüfung**. Dieselbe Liste öffnet sich in den Einstellungen unter **MCP-Server**.
2. Lies die Änderung: Entfernte Wörter sind durchgestrichen, neue unterstrichen. Zeichen, die man nicht sieht, stehen als Codes da, etwa U+200B. Lies sie auch dann, wenn du selbst darum gebeten hast: Eine App kann durch einen gelesenen Text in die Irre geführt werden.
3. Drücke **Änderung übernehmen**, **Ablehnen** oder **Ablehnen und dieser App das Fragen verbieten**.

- Eine Anfrage wartet 30 Minuten, und eine App darf 3 wartende haben. Wenn du Molfar Vertep beendest, verfallen sie.
- Hat sich die Karte nach der Anfrage geändert, wird nichts geschrieben, und die App muss neu fragen.
- **Rückgängig** setzt den alten Text bis knapp eine Stunde nach dem Übernehmen zurück.

## Beenden

- **Zugriff entfernen** neben dem Namen der App beendet ihn sofort. Um wieder Zugriff zu geben, füge die App neu hinzu.
- Wenn du **Externen Apps das Lesen erlauben** abhakst, pausieren alle Apps, und die Liste bleibt.
- Der Zugriff endet außerdem an seinem Datum.

Die Zeile zeigt, wann die App zuletzt etwas gelesen hat.

## Kosten

Molfar Vertep berechnet dafür nichts und ruft kein Modell auf. Was die andere App liest, geht aber an deren eigenen Modellanbieter, der dir das berechnen oder auf deinen Tarif anrechnen kann.

> Die andere Richtung, Tools, die Molfar Vertep selbst aufruft, ist die Liste über diesem Block. Siehe [[settings]].
