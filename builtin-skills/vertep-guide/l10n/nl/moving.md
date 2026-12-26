<!-- source: 6827b22e7288 -->
# Neem je gesprekken mee en speel op een telefoon

Welke weg je kiest als je je gesprekken op een telefoon, op een andere computer of in een andere kopie van Molfar Vertep wilt. Dezelfde vragen staan in het accountmenu, "Telefoon en andere apparaten".

## Welke weg heb ik nodig?

- **Spelen op een telefoon, de computer blijft aan:** Open Molfar Vertep van de computer op de telefoon. Er gaat niets verplaatst.
- **Spelen op een Android-telefoon zonder de computer:** Installeer de Android-app en gebruik daarna Sync.
- **Verhuizen naar een andere computer:** Gebruik Sync.
- **Ga van `Molfar-Vertep.bat` naar de desktop-app:** De desktop-app verhuist je gesprekken naar zichzelf.
- **Een kopie bewaren voor het geval iets stukgaat:** Exporteer een back-upbestand.

## Op een telefoon, terwijl de computer aanstaat

1. Open op de computer Instellingen, "Server" en zet "Andere apparaten in mijn netwerk toestaan" aan. Er verschijnt een QR-code.
2. Richt de camera van de telefoon op de code. Beide moeten op hetzelfde Wi-Fi zitten.
3. Meld je aan met dezelfde naam en hetzelfde wachtwoord.

Dit zijn dezelfde gesprekken, dus wat je op de telefoon schrijft staat meteen op de computer. Dit werkt ook op een iPhone. Als de computer slaapt of Molfar Vertep gestopt wordt, kan de telefoon er niet bij.

## Op een Android-telefoon, zonder de computer

1. Installeer op de telefoon de Android-app: het `.apk`-bestand op de releasespagina op GitHub. Maak er een account in aan.
2. Open op de computer "Apparaten synchroniseren" in het accountmenu, meld je aan met Google en druk op "Verzenden".
3. Open op de telefoon "Apparaten synchroniseren", meld je aan met hetzelfde Google-account en druk op "Ophalen".

Vanaf dan druk je op "Verzenden" waar je stopt en op "Ophalen" waar je verdergaat. Er is geen app voor iPhone.

## Naar een andere computer, of een andere kopie op deze

1. Open in de oude kopie "Apparaten synchroniseren" en meld je aan met Google. Zonder Google kies je een map die beide kopie's kunnen openen: een USB-stick of een gedeelde map.
2. Om je API-sleutels mee te nemen zet je ze aan onder "Wat er meegaat" en stel je een wachtwoordzin in. Anders voer je de sleutels opnieuw in.
3. Druk op "Verzenden" en wacht tot het klaar is.
4. Maak in de nieuwe kopie een account aan en open "Ik heb al ergens gesprekken" op het welkomstscherm. Verbind hetzelfde Google-account of dezelfde map en druk op "Ophalen".

Doe stap 4 voordat je apps installeert in de nieuwe kopie: dan vraagt die je niets. Als die vraagt welke versie je wilt houden, kies je "Neem de gesynchroniseerde". De oude kopie houdt alles. Na de verhuizing heeft elke kopie zijn eigen nieuwe gesprekken tot je weer synchroniseert.

## Van Molfar-Vertep.bat naar de desktop-app

Bij zijn eerste start vindt de desktop-app de kopie die je met `Molfar-Vertep.bat` start en biedt aan diens gesprekken te verhuizen. Stop die kopie eerst, en kies dan “Move my chats”. Je account, gesprekken, personages, apps, instellingen en sleutels verhuizen naar de app. Ze gaan naar de map die je koos bij het installeren van de app. Met veel gesprekken kan dit enkele minuten duren, het langst als de map op een andere schijf staat. Het venster laat zien hoever het is.

De app controleert elk bestand en opent de gesprekken op de nieuwe plek. Pas daarna maakt die de oude plek leeg. Als die op een andere schijf stond, gaat de oude kopie naar de prullenbak als een map met de naam “Molfar Vertep old chats”. Leeg de prullenbak als je ziet dat alles er is. Als er onderweg iets misgaat, blijven je gesprekken gewoon waar ze waren.

Na de verhuizing opent `Molfar-Vertep.bat` dezelfde gesprekken. Een oudere versie daarvan laat een lege Molfar Vertep zien totdat die bijwerkt.

Als je “Start empty” koos, of je kopie staat ergens anders, klik dan met de rechtermuisknop op het pictogram bij de klok en kies “Move chats here from another copy…”. Gesprekken die de app al heeft worden niet gemengd met de nieuwe: die worden apart gezet in een eigen map, en de app laat zien waar. Hetzelfde menu-item haalt ze terug.

## Een back-upbestand

Instellingen, "Back-up", "Profiel exporteren" maakt één bestand. Het bevat een profiel tot 512 MB. Een groter, meestal door veel afbeeldingen, past niet: gebruik Sync.

Zie ook [[devices]], [[desktop-app]].
