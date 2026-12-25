<!-- source: afd7b7a26dbf -->
# Urządzenia, synchronizacja i kopie zapasowe

Jak używać Molfar Vertep na telefonie, nosić swoje historie między urządzeniami, zainstalować go jak aplikację i przenieść się na nowy komputer. Nie wiesz, których z tych rzeczy potrzebujesz? Zacznij od [[moving]].

## Otwieranie z telefonu

W Ustawieniach, Serwerze „Zezwól innym urządzeniom w mojej sieci” pozwala telefonowi lub innemu komputerowi w tej samej sieci otworzyć Molfar Vertep. Kod QR pokazuje adres; zeskanuj go aparatem telefonu. Każde konto nadal wymaga hasła. Telefony pozwalają na mikrofon i instalację jako aplikacja tylko przez HTTPS, więc w tym celu włączasz „Używaj HTTPS” w tej samej sekcji. Te sekcje są widoczne dla administratora.

## Instalacja jako aplikacja

„Zainstaluj aplikację” w menu konta umieszcza Molfar Vertep na ekranie głównym lub na liście aplikacji komputera. Otwiera się wtedy we własnym oknie, bez paska przeglądarki, ale przeglądarka nadal działa w tle. Na komputerze jest też program, który nie potrzebuje przeglądarki: [[desktop-app]]. Na iPhonie pokazuje, gdzie Safari to trzyma: Udostępnij, potem Do ekranu początkowego. Telefon, który otwiera Twój komputer pod adresem http, najpierw potrzebuje https, a okno dialogowe wyjaśnia, jak to zrobić. Otwarta aplikacja ma też „Pełny ekran”, który otwiera ją we własnej karcie przeglądarki, którą możesz zainstalować.

## Synchronizacja

„Synchronizuj urządzenia” w menu konta lub Ustawienia, Synchronizacja. Zaloguj się przez Google raz na każdym urządzeniu. Gdy kończysz grę, naciśnij „Wyślij”; na drugim urządzeniu naciśnij „Pobierz” i graj dalej. Po pierwszym razie podróżują tylko zmiany. To, jakiego modelu embeddingów używa urządzenie (Ustawienia, Pamięć), nie jest synchronizowane: każde urządzenie zachowuje własny wybór.

- Ty wybierasz, co podróżuje: aplikacje i ich dane, czaty i projekty Molfara, obrazy, dźwięk i wideo oraz klucze API z ustawieniami MCP. Klucze podróżują tylko, jeśli je włączysz, zabezpieczone frazą hasła, którą wpisujesz na każdym urządzeniu.
- Jeśli to samo zmieniło się na obu urządzeniach, wybierasz, którą wersję zachować. Lista jest posortowana według aplikacji (Roleplay, Social, Molfar i własne ustawienia silnika), a pod każdą na zamknięte foldery: Czaty, Presety, Lorebooki, Świat i tak dalej. „Moje” lub „Zsynchronizowane” na folderze odpowiada za wszystko w nim; otwórz folder, aby odpowiadać jedno po drugim. „Zachowaj moje” i „Weź zsynchronizowane” na górze odpowiadają za wszystko naraz. Wersja, której nie zachowujesz, jest zapisywana na 30 dni.
- Czat Roleplay to jeden wybór. Jego Świat, Dashboard i pamięć idą z nim, a wiersz pod czatem mówi, które z nich obejmuje wybór. Nigdy więc nie kończysz z wiadomościami z jednego urządzenia i Światem z drugiego.
- Kod aplikacji zawsze pozostaje w całości. Jeśli zaktualizowano aplikację do różnych wersji na dwóch urządzeniach, bez pytania zostaje nowsza. Jeśli na jednym z nich kod zmieniono ręcznie, pojawia się jedno pytanie pod „Kod aplikacji” i podaje obie wersje. W tym celu zaktualizuj Molfar Vertep na każdym urządzeniu: gdy drugie urządzenie wysłało dane ze starszego silnika, też zobaczysz pytanie; wybierz wtedy nowszą wersję.
- Pliki, które Roleplay i Social zapisują dla siebie (liczniki, timery, listy, które budują ponownie), nie są brane pod uwagę. Wygrywa nowsza wersja, a lista mówi, ile zostało tak rozstrzygniętych.
- Jest też opcja „Folder” dla folderu synchronizowanego (Syncthing, Google Drive na komputer) lub pamięci USB.

## Kopia zapasowa

Ustawienia, Kopia zapasowa eksportuje cały Twój profil: aplikacje z ich danymi, pamięć Molfara i czaty. Naciśnij „Eksportuj profil”. Dodaj hasło, aby dołączyć swoje klucze API, zaszyfrowane; bez niego kopia nie ma kluczy i wpisujesz je ponownie. Import najpierw pokazuje, co jest w środku. Gdy naciskasz „Zastąp mój profil”, Twój obecny profil jest zapisywany, zanim zostanie zastąpiony.

Jeden plik kopii zapasowej mieści profil o rozmiarze do 512 MB. Przy większym profilu i przy częstym przenoszeniu tam i z powrotem użyj Sync.

## Tylko jedna aplikacja

Szczegóły aplikacji na stronie głównej mają „Eksportuj aplikację”, co tworzy plik kopii zapasowej tylko tej aplikacji. „Importuj aplikację” przyjmuje taki plik. Zobacz [[apps]].

Zobacz też [[settings]].
