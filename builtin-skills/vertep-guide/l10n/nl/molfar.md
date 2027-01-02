<!-- source: cd84ae9fc9b0 -->
# Molfar, je agent

Molfar is de AI-agent die in Molfar Vertep is ingebouwd. Alles hier bestaat uit gewone bestanden, en hij bewerkt die bestanden voor je. Lees deze pagina als je iets aan je apps wilt veranderen en het niet met de hand wilt doen.

## Waar hij woont

Open de rij "Molfar" op de startpagina. Hij krijgt een eigen tabblad, de agentpagina. Schrijf in het vak en druk op Enter om te verzenden (op een telefoon maakt Enter een nieuwe regel en verstuurt de pijlknop). Typ `/` voor commando's en sjablonen, of `@` om een bestand of iets van een app te noemen (een personage, lorebook, preset, persona, groep, wereld, agent, chat of Chronicle-record), zodat hij precies daarnaar kijkt. De lijst toont wat je na `@` typt als zoekregel; de chips eronder tonen maar één soort, of alleen bestanden.

Stop beëindigt een run meteen; dat antwoord zegt dan "Stopped", zodat een afgebroken antwoord er nooit af uitziet. Een antwoord dat niet lukte zegt "Failed" met de reden; als er nog niets gedaan is, stuurt "Try again" hetzelfde bericht opnieuw. Notities en fouten verschijnen rechtsboven: een notitie verdwijnt vanzelf, een fout blijft staan tot je hem sluit, en "Show all" opent een lange in zijn geheel.

Met een app open zet "Split" Molfar links en de app live rechts, zodat je hem ziet veranderen terwijl je vraagt. Op een telefoon is hij gewoon een ander tabblad.

## Wat hij kan

Molfar kan met veel bestanden tegelijk werken, zoals alle personagekaarten of alle items van een lorebook. Vraag dingen als “Hoeveel kaarten hebben geen tags?”, “Welke items staan uit?” of “Wat is het verschil tussen deze twee boeken?”. Hij rekent het antwoord uit op je computer en stuurt het model alleen het aantal en een kort voorbeeld, zodat zulke vragen goedkoop blijven. Als een bestand niet gelezen kon worden, zegt hij dat, want het aantal laat het dan weg.

Hij kan ook hetzelfde veld in meerdere bestanden in één stap wijzigen. Elk bestand wordt eerst gecontroleerd: als één controle mislukt, wordt er niets geschreven. Als een bestand verandert terwijl hij werkt, meldt hij welke bestanden zijn gewijzigd en welke ongemoeid zijn gelaten.

- Een app veranderen: de schermen, het gedrag, de kleuren, de indeling.
- Een nieuwe app maken vanuit een startpunt en die daarna samen met jou uitbouwen.
- Gegevens in apps bewerken, bijvoorbeeld personagekaarten en lorebooks, zelfs heel grote.
- Plug-ins toevoegen en thema's wijzigen.
- Afbeeldingen genereren met de beeldmodellen die je hebt ingesteld.
- Naar een afbeelding kijken: een screenshot die je hebt bijgevoegd of een afbeeldingsbestand in de werkruimte. Als zijn eigen model niet kan kijken, kijkt het "Beeldmodel" uit "Verbindingen en modellen" en vertelt het hem.
- Notities bijhouden en geheugenitems en vaardigheden voorstellen.
- Als je de beheerder bent, helpen met accounts en serverinstellingen. Elke zulke wijziging wacht op je goedkeuring.

Hij kijkt voordat hij iets verandert, werkt in kleine stappen, controleert zijn werk en eindigt met een kort verslag van wat er veranderd is en hoe je het ongedaan maakt. Terwijl hij werkt, noemt de regel boven zijn antwoord in gewone woorden de stap waar hij mee bezig is ("Reading a file", "Changing settings"), telt de stappen als hij klaar is en noemt een stap die mislukte. Daaronder blijft de lijst met stappen open: lezen en zoeken worden samengevouwen tot één regel "Looked around", zijn redenering tot één regel "Reasoning", en elke wijziging is een eigen stap met de diff. "Steps / Master view" boven de lijst schakelt naar het ruwe logboek (de eigen naam van elke tool, de argumenten en hoe lang het duurde) met een link naar de prompt in de Inspector. Je laatste keuze geldt voor elke chat.

## Zijn naam, zijn afbeelding en jouw kleuren

In Instellingen > Molfar kun je in het blok "Name and portrait" hem een andere naam geven en je eigen afbeelding kiezen. De naam verschijnt door de hele app, in meldingen en in de gids, en hij luistert ernaar. "Use the default name" en "Use the default picture" brengen Molfar terug. De afbeelding wordt vierkant bijgesneden. Alleen jij kunt ze wijzigen: hij niet. In zijn vaste instructies kun je `{{agent}}` schrijven waar hij zijn eigen naam moet zeggen.

Om de kleuren van de interface te wijzigen, open je het menu rechtsboven en druk je onder Theme op "New theme from this one". Dat slaat de kleuren die je nu ziet op als een bestand, `themes/<name>.json`, en schakelt erover. Vraag daarna aan Assistant om ze te wijzigen: typ @, kies dat bestand en zeg wat je wilt, bijvoorbeeld "maak het accent dichter bij maroon en de donkere kleuren een beetje blauwer". Je ziet de wijziging voordat je op Apply drukt. Als Assistant een kleurnaam zou gebruiken die niet bestaat, of de tekst moeilijk leesbaar zou maken, corrigeert het zichzelf eerst. De Agent-modus kan ook een thema vanaf niets maken, met de vaardigheid "shell-theme".

## Wat hij eerst vraagt

- **Grote of onduidelijke verzoeken.** Voor een nieuwe app of een grote functie stelt hij eerst een paar vragen met opties.
- **Beschermde bestanden.** Standaard zijn de bronbestanden van een app en de hoofdpagina beschermd, en ook zijn eigen vaste instructies en het bestand met modelparameters. Een kaart vraagt "Allow" of "Don't allow", en het antwoord geldt alleen voor dat ene verzoek. Je bewerkt de lijst in Instellingen, Molfar.
- **Kosten.** Voor een grote taak, een betaalde testgeneratie of een betaalde afbeelding toont hij een schatting en wacht hij op je ja. Zodra je bij een grote taak doorgaan zegt, zet een dunne balk boven het berichtvak de uitgaven van de run af tegen die schatting ("80% of the estimate · $0.40 of $0.50"), met Review (elke stap volledig) en Stop. Vanaf 80% wordt de balk amberkleurig en staat er "Close to the estimate", daarboven "Over the estimate". De balk meet alleen: niets stopt vanzelf als de schatting op is. Verander dit in Instellingen, Molfar, Kostencontroles.
- **Shell-commando's.** Hangt af van de modus, zie hieronder.
- **Wijzigingen in de gegevens van een app.** Een app kan vragen dat Molfar het eerst vraagt voordat hij via die app haar gegevens wijzigt; Roleplay doet dat bij het toepassen of ongedaan maken van wijzigingen aan een personagekaart. Een kaart toont de vraag van de app, wat er zou veranderen en de twee knoppen van de app ("Apply" en "Skip", tenzij de app andere noemt), in elke modus, ook bij Works on its own. Alleen bij ja wordt de wijziging verstuurd; bij nee wordt niets geschreven en gaat hij zonder verder.

Een ja of nee over een stap die hij gaat zetten (een beschermd bestand, een shell-commando, een geheugenitem, kosten) verschijnt in die stap in zijn antwoord, gemarkeerd met "Waiting for you", met het commando of de diff, de keuzes en "Skip and explain" om nee te zeggen met een reden die hij leest. De lijst met stappen gaat vanzelf open, en een regel boven het berichtvak zegt dat hij wacht, met "Show" om terug te scrollen naar de stap. Een vraag die hij jou stelt (met opties of in je eigen woorden) blijft boven het berichtvak staan.
- **Een heel lange taak.** Na elke 150 tool calls vraagt hij of hij door moet gaan; met "Stop" meldt hij wat klaar is en wat er nog over is. Met kostencontroles uit vraagt hij het niet.

Hij stopt ook uit zichzelf als hij in cirkels draait: dezelfde call met hetzelfde antwoord wordt vanaf de vijfde keer geweigerd, en na veel weigeringen eindigt de run met een regel die dat zegt. Wat hij heeft gewijzigd, blijft staan.

## Hoe een bericht wordt uitgevoerd

De rij boven het berichtvak bevat alles wat bepaalt hoe je volgende bericht wordt uitgevoerd: hoeveel Molfar doet, het model en zijn redenering, en de rechten. Terwijl hij werkt, geldt een wijziging daar voor het volgende bericht. Als Agent leest hij ook een bericht dat je intussen stuurt, na zijn huidige stap. Een snel antwoord en Assistant lezen er geen: je woorden wachten in het vak tot het antwoord klaar is.

- **Quick answer** (2 model calls) is de informatiebalie van de gids: vraag hoe iets in Molfar Vertep of in een geïnstalleerde app werkt. De eerste call kiest de gidspagina's die de vraag beantwoorden, de tweede antwoordt op basis daarvan, met de stappen. Geen tools, geen bestanden, geen eerdere berichten, dus het is goedkoop en snel. Als de gids de vraag niet dekt, zegt het antwoord dat en noemt het de pagina's die er het dichtst bij komen. Vraag je het om iets in je werkruimte te doen of te controleren, dan zegt het antwoord dat dat werk voor Agent is en biedt het "Ask again as Agent" aan. Een snel antwoord is gemarkeerd met "Quick answer".
- **Assistant** werkt aan maximaal 3 bestanden die je met @ kiest: een kaart, een lorebook, een preset, een agent, een wereld, een chat, een Chronicle-record of elk tekstbestand. Het leest alleen die bestanden en je woorden. Het antwoordt erover (bijvoorbeeld een chat samenvatten of een kaart beoordelen) of wijzigt er een, getoond als diff met "Apply" en "Don't apply"; er wordt niets geschreven voordat je op Apply drukt. Een afbeelding die in een bestand is opgeslagen, zoals de portretfoto van een kaart, telt niet mee voor hoe groot het bestand mag zijn en blijft zoals het is. Chats worden alleen gelezen, nooit gewijzigd. In een chat die alleen plant, toont het de wijziging en schrijft het niets. Als het bestand veranderde terwijl de kaart open stond, wordt er niets geschreven en zegt het antwoord dat. Een verzoek dat te groot is, eindigt met "Ask again as Agent". Het antwoord is gemarkeerd met "Assistant", samen met hoe het afliep.
  Naast Assistant in het menu (eronder op een telefoon) kies je het maximum aantal calls dat één bericht mag kosten: 1-2 (de standaard), 2-3, 3-5 of 5-7. Een groter budget laat een lange wijziging in stappen verlopen, nog steeds met één Apply aan het eind. Als de calls eerder op zijn, krijg je het tot dan toe gedane deel om toe te passen, en zegt het antwoord dat je meer calls moet kiezen of opnieuw moet vragen voor de rest.
- **Agent** (veel calls) werkt in je werkruimte: het leest, wijzigt en controleert bestanden, apps en instellingen.

De laatste keuze blijft voor elke chat staan tot je hem verandert.

In een project begint een nieuwe chat met het model en de redenering die je het laatst in dat project koos.

Naast het model zegt een klein label waar het draait: "On this machine" (een model op je eigen computer of thuisnetwerk) of "Cloud" (bij de provider, via internet). Als de modellenlijst niet zegt waar een model draait, staat er "Not known". Op een telefoon staat dezelfde regel onderaan het modelvenster.

Onder elk antwoord zegt één regel wat het kostte, bijvoorbeeld "2 model calls · 6 tool calls · 12.0k tok". Tik erop voor de details. De tokenaantallen zijn die van de provider zelf; hoe de input zich verdeelt over prompt, tools, eerdere taken en toolresultaten is een schatting van Molfar. Als de provider geen aantallen meldde, staat er "usage not reported" in plaats van 0. De promptinspecteur markeert snelle antwoorden en Assistant-verzoeken, en toont ze bij de chat waar ze bij horen.

## Modus

De rechtenkiezer in die rij (het schild) bepaalt wat hij mag doen zonder te vragen. Elke chat houdt zijn eigen keuze; een nieuwe chat begint met je laatste.

- **Works on its own** plant grote wijzigingen eerst, en bewerkt en voert daarna commando's uit.
- **Asks before commands** slaat de planstap over en toont elk shell-commando voor je ja.
- **Only plans** leest en plant alleen, en verandert niets. Na een plan schakelt "Apply proposal" over naar Works on its own en voert het uit.

## Hoe je iets ongedaan maakt

Onder een antwoord dat iets veranderde zie je één regel, zoals "Changed 3 files · memory +1 · 2 questions", met "What changed" (de lijst met bestanden, geheugenitems en vaardigheden) en Undo. Undo vraagt eerst, zet daarna de code van elke app terug zoals die vóór die run was en vergeet de geheugenitems die de run heeft opgeslagen. Je chats en uploads blijven. Een vaardigheid die de run opsloeg, een item dat een ouder item verving, of een item dat hij verwijderde ("memory −1") wordt daar niet teruggedraaid; wijzig die in Memory and skills. De projectinstellingen van een app hebben ook Checkpoints: opgeslagen punten van de code van de app, die Molfar maakt voordat hij de app verandert. Je kunt er zelf een toevoegen met "Save checkpoint", en Restore vraagt eerst. Elk herstel wordt zelf ook opgeslagen, dus dat kan ongedaan worden gemaakt.

## Geheugen en vaardigheden

"Memory and skills" staat in het ⋯-menu bovenaan de chat. Het opent als kaarten: About you and everything, één kaart per project met geheugen, Skills, My commands (je eigen prompts uit de map met commando's), Templates en de promptinspecteur; een kaart opent zijn editor, en Back brengt je terug naar de kaarten. Het zoekvak boven de kaarten doorzoekt al het geheugen. Het geheugen bevat wat hij tussen chats bewaart; hij stelt items voor en slaat er een pas op als jij akkoord gaat. Vraag hem iets te vergeten en hij toont het item met "Remove", "Later" en "Keep"; alleen "Remove" verwijdert het. Vaardigheden zijn korte instructies voor een soort klus; "New skill" schrijft er een en "Improve with Molfar" verfijnt die. Zie [[projects-and-chats]] voor de projectgebonden vaardigheden.

### De Inbox

De bel bovenaan de pagina bevat wat op je wacht, met een getal als er iets is. Een kaart die een geheugenitem of een vaardigheid voorstelt, heeft drie antwoorden: "Save", "Later" en "Skip". "Later" laat het voorstel in de Inbox staan, en dat geldt ook voor een kaart waar niemand op antwoordde en voor een suggestie die Molfar na een lange taak doet.

- Een geheugenitem kun je bewerken voordat je het opslaat. Een vaardigheid wordt volledig getoond, of als diff wanneer ze een vaardigheid wijzigt die je al hebt, en wordt opgeslagen zoals ze getoond wordt. Om haar te veranderen, sla je haar over en vertel je Molfar wat hij moet aanpassen.
- "Skip" wordt onthouden, zodat Molfar hetzelfde voorstel niet terugbrengt. "Skip all" maakt de lijst leeg.
- Een chat die klaar was terwijl je in een andere chat zat, wacht ook in de Inbox, met "Open" en "Dismiss". De chatlijst markeert hem op dezelfde manier.

## Goed om te weten

- Kleine of gratis modellen: met "Small-model mode" (Instellingen, Molfar) stuurt Molfar een kortere prompt.
- De promptinspecteur (⋯-menu bovenaan) toont wat het model echt kreeg. Het totaal met "≈" is de eigen schatting van de engine, aan de hoge kant gerekend; "in / out" is wat de provider telde. De promptweergave van Roleplay telt met een andere methode en toont daarom een lager getal voor dezelfde prompt.
- Lange chats kun je samenvatten met "Compact conversation" of `/compact`.
- Woorden die hier worden gebruikt, staan uitgelegd in [[glossary]].
