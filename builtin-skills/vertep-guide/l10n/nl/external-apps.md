<!-- source: f3dcb085e166 -->
# Toegang voor externe apps

Een andere AI-app op je computer, zoals Claude Desktop of Claude Code, kan je personagekaarten uit Molfar Vertep lezen. Gebruik het als je een kaart daar wilt bespreken of nakijken zonder teksten met de hand te kopiëren. Het staat uit tot je het aanzet. De app leest en mag, als je dat toestaat, om een wijziging vragen; uit zichzelf wijzigt hij niets.

## Aanzetten

1. Open Instellingen en kies **MCP-servers**. Alleen de beheerder ziet het blok **Toegang voor externe apps**.
2. Vink **Externe apps laten lezen** aan.
3. Druk op **App toevoegen**, geef de app een naam, kies hoe lang de toegang duurt (1, 7, 30 of 90 dagen) en of hij ook lorebooks mag lezen. Druk dan nog eens op **App toevoegen**.
4. Kopieer onder **Instellen** de tekst voor je app. Voor Claude Desktop zet je die in het configuratiebestand en start je Claude Desktop opnieuw. Voor Claude Code voer je de opdracht uit in een terminal.

Molfar Vertep moet draaien terwijl de andere app leest. Ze draaien op dezelfde computer; een telefoon of een andere computer kan dit niet gebruiken.

## Wat de app kan lezen

- De lijst van je kaarten: namen en tags.
- De velden van een kaart, een paar tegelijk.
- Items uit de lorebooks, als je dat hebt toegestaan.

Hij krijgt nooit chats, het eigen wereldboek van een chat, geheugen, gewoonten, API-sleutels of je bestanden.

## Om een wijziging laten vragen

Onder de naam van de app staat een aparte schakelaar, **Mag vragen om kaarten te wijzigen**. Die staat voor elke app uit tot je hem aanvinkt. De app mag dan vragen om telkens één tekstveld van één kaart te wijzigen, bijvoorbeeld het scenario. De naam, tags, begroetingen, lorebooks, gewoonten, de Ziel en afbeeldingen blijven buiten bereik.

1. Als een app iets vraagt, verschijnt bovenin de knop **Wijzigingen om te bekijken**. Dezelfde lijst opent via Instellingen, **MCP-servers**.
2. Lees de wijziging: verwijderde woorden zijn doorgestreept, nieuwe onderstreept. Tekens die je niet ziet staan er als code, zoals U+200B. Lees hem ook als je er zelf om vroeg: een app kan misleid zijn door een tekst die hij las.
3. Druk op **Deze wijziging toepassen**, **Weigeren** of **Weigeren en deze app niet meer laten vragen**.

- Een verzoek wacht 30 minuten en een app mag er 3 laten wachten. Als je Molfar Vertep sluit, vervallen ze.
- Is de kaart na het verzoek veranderd, dan wordt er niets geschreven en moet de app het opnieuw vragen.
- **Ongedaan maken** zet de oude tekst terug, tot bijna een uur na het toepassen.

## Stoppen

- **Toegang verwijderen** naast de naam van de app stopt hem meteen. Om weer toegang te geven, voeg je de app opnieuw toe.
- **Externe apps laten lezen** uitvinken pauzeert alle apps en houdt de lijst.
- De toegang eindigt ook op zijn datum.

De rij toont wanneer de app voor het laatst iets las.

## Kosten

Molfar Vertep rekent hier niets voor en roept geen model aan. Maar wat de andere app leest, gaat naar zijn eigen modelaanbieder, die je dat kan aanrekenen of van je abonnement kan aftrekken.

> De andere richting, tools die Molfar Vertep zelf aanroept, is de lijst boven dit blok. Zie [[settings]].
