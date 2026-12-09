<!-- source: a1a0921d14dc -->
# Molfar, je agent

Molfar is de AI-agent die in Molfar Vertep is ingebouwd. Alles hier bestaat uit gewone bestanden en hij bewerkt die bestanden voor je. Lees deze pagina als je iets aan je apps wilt veranderen en het niet met de hand wilt doen.

## Waar hij woont

Open de rij "Molfar" op de startpagina. Hij krijgt een eigen tabblad, de agentpagina. Schrijf in het vak en druk op Enter om te verzenden (op een telefoon maakt Enter een nieuwe regel en verstuurt de pijlknop). Typ `/` voor commando's en sjablonen, of `@` om een bestand, personage, lorebook of voorinstelling te noemen zodat hij precies daarnaar kijkt.

Met een app open zet "Splitsen" Molfar links en de app live rechts, zodat je hem ziet veranderen terwijl je vraagt. Op een telefoon is hij gewoon een ander tabblad.

## Wat hij kan

- Een app veranderen: de schermen, het gedrag, de kleuren, de indeling.
- Een nieuwe app maken vanuit een startpunt en die dan met jou uitbouwen.
- Gegevens in apps bewerken, bijvoorbeeld personagekaarten en lorebooks, zelfs hele grote.
- Plug-ins toevoegen en thema's wijzigen.
- Afbeeldingen genereren met de beeldmodellen die je hebt ingesteld.
- Notities bijhouden en geheugenitems en vaardigheden voorstellen.
- Als je de beheerder bent, helpen met accounts en serverinstellingen. Elke zulke wijziging wacht op je goedkeuring.

Hij kijkt voordat hij verandert, werkt in kleine stappen, controleert zijn werk en eindigt met een kort verslag van wat er is veranderd en hoe je het ongedaan maakt.

## Wat hij eerst vraagt

- **Grote of onduidelijke verzoeken.** Voor een nieuwe app of een grote functie stelt hij eerst een paar vragen met opties.
- **Beschermde bestanden.** Standaard zijn de bronbestanden van een app en de hoofdpagina beschermd, en ook zijn eigen vaste instructies en het modelparametersbestand. Een kaart vraagt "Toestaan" of "Niet toestaan", en het antwoord geldt alleen voor dat ene verzoek. Je bewerkt de lijst in Instellingen, Molfar.
- **Kosten.** Voor een grote taak, een betaalde testgeneratie of een betaald beeld toont hij een schatting en wacht op je ja. Verander dit in Instellingen, Molfar, Kostencontroles.
- **Shell-commando's.** Afhankelijk van de modus, hieronder.
- **A very long task.** Na elke 150 tool calls vraagt hij of hij door moet gaan; met "Stop" laat hij weten wat klaar is en wat er nog rest. Met kostencontroles uit vraagt hij het niet.

Hij stopt ook uit zichzelf wanneer hij in cirkels draait: dezelfde call met hetzelfde antwoord wordt vanaf de vijfde keer geweigerd, en na veel weigeringen eindigt de run met een regel die dat zegt. Wat hij heeft gewijzigd, blijft staan.

## Modus

De modusknop in de koptekst bepaalt wat hij zonder te vragen mag doen:

- **Volledig** plant grote wijzigingen eerst en bewerkt en voert daarna commando's uit.
- **Accepteren** slaat de planstap over en vraagt voor elk shell-commando.
- **Plannen** leest en plant alleen en verandert niets. Na een plan verlaat "Voorstel toepassen" de modus en voert het uit.

## Hoe je ongedaan maakt

Onder een antwoord dat een app veranderde zie je "Gewijzigd <app> · N bestanden · Ongedaan maken". Ongedaan maken vraagt eerst en zet de code van de app daarna terug zoals die vóór die uitvoering was. Je chats en uploads blijven. De projectpagina van een app heeft ook controlepunten: opgeslagen punten van de code van de app, die Molfar maakt voordat hij de app verandert. Je kunt zelf toevoegen met "Controlepunt opslaan", en Herstellen vraagt eerst. Elke herstelactie wordt zelf ook opgeslagen, dus die kan ongedaan worden gemaakt.

## Geheugen en vaardigheden

De hersenknop opent "Geheugen en vaardigheden". Geheugen bevat wat hij tussen chats bewaart; hij stelt items voor en slaat er een pas op als jij akkoord gaat. Vaardigheden zijn korte instructies voor een soort klus; "Nieuwe vaardigheid" schrijft er een en "Verbeteren met Molfar" verfijnt die. Zie [[projects-and-chats]] voor de projectspecifieke.

### De postbus

Een kaart die een geheugenitem of een vaardigheid voorstelt, heeft drie antwoorden: "Save", "Later" en "Skip". "Later" laat het voorstel staan in het tabblad "Mailbox" van "Geheugen en vaardigheden", en dat geldt ook voor een kaart waar niemand op antwoordde en voor een suggestie die Molfar na een lange taak doet. Een getal op de hersenknop laat zien hoeveel er wachten; als er iets wacht, opent de knop op het tabblad "Mailbox".

- Een geheugenitem kun je bewerken voordat je het opslaat. Een vaardigheid wordt volledig getoond, of als diff wanneer ze een vaardigheid wijzigt die je al hebt, en wordt opgeslagen zoals ze getoond wordt. Om haar te wijzigen sla je haar over en vertel je Molfar wat hij moet aanpassen.
- "Skip" wordt onthouden, zodat Molfar hetzelfde voorstel niet terugbrengt. "Skip all" maakt de lijst leeg.
- Een chat die klaar was terwijl je in een andere chat zat, wacht ook op het tabblad "Mailbox", met "Open" en "Dismiss". De chatlijst markeert hem op dezelfde manier.

## Goed om te weten

- Kleine of gratis modellen: "Modus voor kleine modellen" in Instellingen, Molfar stuurt een kortere prompt.
- De oogknop, promptinspecteur, toont wat het model echt is gestuurd. Het totaal met "≈" is de eigen schatting van de engine, aan de hoge kant gerekend; "in / out" is wat de provider telde. De roleplay-prompt-peek telt met een andere methode en toont daarom een lager getal voor dezelfde prompt.
- Lange chats kunnen met "Gesprek comprimeren" of `/compact` in een samenvatting worden gevouwen.
- Woorden die hier worden gebruikt, staan uitgelegd in [[glossary]].
