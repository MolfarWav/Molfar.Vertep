<!-- source: cd84ae9fc9b0 -->
# Molfar, Twój agent

Molfar to agent AI wbudowany w Molfar Vertep. Wszystko tutaj to zwykłe pliki, a on edytuje te pliki za Ciebie. Przeczytaj tę stronę, jeśli chcesz coś zmienić w swoich aplikacjach i nie chcesz robić tego ręcznie.

## Gdzie mieszka

Otwórz wiersz „Molfar” na stronie startowej. Dostaje on własną kartę, stronę agenta. Pisz w polu i naciśnij Enter, aby wysłać (na telefonie Enter robi nową linię, a wysyła przycisk ze strzałką). Wpisz `/`, aby zobaczyć polecenia i szablony, albo `@`, aby wskazać plik lub rzecz z aplikacji (postać, lorebook, preset, personę, grupę, świat, agenta, czat albo wpis Kroniki), żeby spojrzał dokładnie na tę jedną. Lista pokazuje to, co wpiszesz po `@`, jako swoją linię wyszukiwania; plakietki pod nią pokazują tylko jeden rodzaj albo tylko pliki.

Stop od razu kończy przebieg; ta odpowiedź mówi wtedy „Stopped”, więc ucięta odpowiedź nigdy nie wygląda na skończoną. Odpowiedź, która się nie udała, mówi „Failed” i podaje powód; jeśli nic jeszcze nie zrobiono, „Try again” wysyła tę samą wiadomość jeszcze raz. Notatki i błędy pojawiają się w prawym górnym rogu: notatka znika sama, błąd zostaje, dopóki go nie zamkniesz, a „Show all” otwiera długi komunikat w całości.

Przy otwartej aplikacji „Split” umieszcza Molfara po lewej, a aplikację na żywo po prawej, więc widzisz, jak się zmienia, gdy pytasz. Na telefonie jest po prostu kolejną kartą.

## Co potrafi

Molfar może pracować na wielu plikach naraz, na przykład na wszystkich kartach postaci albo wszystkich wpisach lorebooka. Pytaj na przykład: „Ile kart nie ma tagów?”, „Które wpisy są wyłączone?” albo „Czym różnią się te dwie księgi?”. Odpowiedź wylicza na Twoim komputerze, a do modelu wysyła tylko liczbę i krótką próbkę, dzięki czemu takie pytania są tanie. Jeśli jakiegoś pliku nie udało się odczytać, mówi o tym, bo wtedy liczba go pomija.

Potrafi też zmienić to samo pole w kilku plikach w jednym kroku. Najpierw sprawdzany jest każdy plik: jeśli jedno sprawdzenie się nie powiedzie, nic nie zostaje zapisane. Jeśli plik zmieni się w trakcie jego pracy, podaje, które pliki zmienił, a których nie ruszył.

- Zmieniać aplikację: jej ekrany, zachowanie, kolory, układ.
- Tworzyć nową aplikację z szablonu startowego, a potem rozbudowywać ją razem z Tobą.
- Edytować dane wewnątrz aplikacji, na przykład karty postaci i lorebooki, nawet bardzo duże.
- Dodawać wtyczki i zmieniać motywy.
- Generować obrazy modelami obrazów, które skonfigurowałeś.
- Patrzeć na obraz: zrzut ekranu, który załączyłeś, albo plik obrazu w obszarze roboczym. Jeśli jego własny model nie widzi, "Model wizyjny" z "Połączenia i modele" patrzy i mu mówi.
- Prowadzić notatki oraz proponować wpisy pamięci i umiejętności.
- Jeśli jesteś administratorem, pomagać z kontami i ustawieniami serwera. Każda taka zmiana czeka na Twoją zgodę.

Zanim coś zmieni, najpierw się przygląda, pracuje małymi krokami, sprawdza swoją pracę i kończy krótkim raportem: co się zmieniło i jak to cofnąć. Gdy pracuje, wiersz nad jego odpowiedzią prostymi słowami nazywa krok, na którym jest („Reading a file”, „Changing settings”), po zakończeniu liczy kroki i wskazuje krok, który się nie udał. Pod nim lista kroków zostaje otwarta: odczyty i wyszukiwania zwijają się w jeden wiersz „Looked around”, jego rozumowanie w jeden wiersz „Reasoning”, a każda zmiana to osobny krok z własnym diffem. „Steps / Master view” nad listą przełącza na surowy log (własna nazwa każdego narzędzia, jego argumenty i czas trwania) z linkiem do promptu w Inspectorze. Twój ostatni wybór obowiązuje we wszystkich czatach.

## Jego imię, jego obraz i Twoje kolory

W Ustawieniach > Molfar blok „Name and portrait” pozwala nazwać go inaczej i dać mu własny obraz. Imię pokazuje się w całej aplikacji, w powiadomieniach i w przewodniku, a on odpowiada na nie. „Use the default name” i „Use the default picture” przywracają Molfara. Obraz jest przycinany do kwadratu. Tylko Ty możesz je zmieniać: on nie może. W jego stałych instrukcjach możesz wpisać `{{agent}}` tam, gdzie ma powiedzieć własne imię.

Aby zmienić kolory interfejsu, otwórz menu w prawym górnym rogu i naciśnij „New theme from this one” pod Theme. Zapisuje kolory, które teraz widzisz, jako plik `themes/<name>.json` i przełącza na niego. Potem poproś Assistant o ich zmianę: wpisz @, wybierz ten plik i powiedz, czego chcesz, na przykład „make the accent closer to maroon and the dark colours a little more blue”. Zmianę widzisz, zanim naciśniesz Apply. Jeśli Assistant użyłby nazwy koloru, która nie istnieje, albo sprawiłby, że tekst będzie trudny do czytania, najpierw sam się poprawia. Tryb Agent może też stworzyć motyw od zera, umiejętnością „shell-theme”.

## O co pyta najpierw

- **Duże lub niejasne prośby.** Przy nowej aplikacji lub dużej funkcji najpierw zadaje kilka pytań z opcjami.
- **Chronione pliki.** Domyślnie chronione są pliki źródłowe aplikacji i jej główna strona, a także jego własne stałe instrukcje i plik parametrów modelu. Karta pyta „Allow” lub „Don't allow”, a odpowiedź dotyczy tylko tej jednej prośby. Listę edytujesz w Ustawieniach, Molfar.
- **Koszt.** Przed dużym zadaniem, płatnym generowaniem testowym lub płatnym obrazem pokazuje szacunek i czeka na Twoje „tak”. Gdy pozwolisz ruszyć z dużym zadaniem, cienki pasek nad polem wiadomości zestawia to, co przebieg wydał, z tym szacunkiem („80% of the estimate · $0.40 of $0.50”), z Review (każdy krok w całości) i Stop. Od 80% pasek robi się bursztynowy i mówi „Close to the estimate”, a po przekroczeniu „Over the estimate”. Pasek tylko mierzy: nic nie zatrzymuje się samo, gdy szacunek się wyczerpie. Zmienisz to w Ustawieniach, Molfar, Kontrola kosztów.
- **Polecenia powłoki.** Zależnie od trybu, opisanego niżej.
- **Zmiany danych aplikacji.** Aplikacja może wymagać, by Molfar pytał, zanim zmieni przez nią jej dane; Roleplay robi tak przy stosowaniu lub cofaniu zmian w karcie postaci. Karta pokazuje pytanie aplikacji, co by się zmieniło, i dwa przyciski aplikacji („Apply” i „Skip”, jeśli aplikacja nie poda innych), w każdym trybie, także w Works on its own. Zmiana idzie tylko po „tak”; po „nie” nic nie zostaje zapisane, a on działa dalej bez niej.

Pytanie tak lub nie o krok, który zaraz wykona (chroniony plik, polecenie powłoki, wpis pamięci, koszt), pojawia się wewnątrz tego kroku w jego odpowiedzi, oznaczone „Waiting for you”, z poleceniem albo diffem, wyborami i „Skip and explain”, aby odmówić z podaniem powodu, który on przeczyta. Lista kroków otwiera się sama, a wiersz nad polem wiadomości mówi, że czeka, z „Show”, aby przewinąć z powrotem do kroku. Pytanie, które Ci zadaje (z opcjami albo do odpowiedzi własnymi słowami), zostaje nad polem wiadomości.
- **Bardzo długie zadanie.** Po każdych 150 wywołaniach narzędzi pyta, czy kontynuować; „Stop” sprawia, że raportuje, co jest zrobione, a co zostało. Przy wyłączonej kontroli kosztów nie pyta.

Zatrzymuje się też sam, gdy kręci się w kółko: to samo wywołanie z tą samą odpowiedzią jest odrzucane od piątego razu, a po wielu odrzuceniach przebieg kończy się wierszem, który o tym mówi. To, co zmienił, zostaje.

## Jak przebiega wiadomość

Wiersz nad polem wiadomości zawiera wszystko, co decyduje o tym, jak przebiegnie Twoja następna wiadomość: ile robi Molfar, model i jego rozumowanie oraz uprawnienia. Gdy Molfar pracuje, zmiana w tym wierszu dotyczy następnej wiadomości. Jako Agent czyta też wiadomość wysłaną w tym czasie, po bieżącym kroku. Szybka odpowiedź i Assistant nie czytają żadnych: Twoje słowa czekają w polu, aż odpowiedź będzie gotowa.

- **Quick answer** (2 wywołania modelu) to punkt informacyjny przewodnika: zapytaj, jak działa coś w Molfar Vertep albo w zainstalowanej aplikacji. Pierwsze wywołanie wybiera strony przewodnika, które odpowiadają na pytanie, drugie odpowiada na ich podstawie, z krokami. Bez narzędzi, bez plików, bez wcześniejszych wiadomości, więc jest tanio i szybko. Gdy przewodnik nie obejmuje pytania, odpowiedź o tym mówi i wskazuje najbliższe strony. Jeśli poprosisz o zrobienie lub sprawdzenie czegoś w Twoim obszarze roboczym, odpowiedź mówi, że to zadanie dla Agent, i proponuje „Ask again as Agent”. Szybka odpowiedź jest oznaczona „Quick answer”.
- **Assistant** pracuje na maksymalnie 3 plikach, które wskażesz przez @: karcie, lorebooku, presecie, agencie, świecie, czacie, wpisie Kroniki albo dowolnym pliku tekstowym. Czyta tylko te pliki i Twoje słowa. Albo odpowiada o nich (na przykład streszcza czat albo ocenia kartę), albo zmienia jeden z nich, pokazując to jako diff z „Apply” i „Don't apply”; nic nie zostaje zapisane, zanim nie naciśniesz Apply. Obraz przechowywany wewnątrz pliku, taki jak portret karty, nie liczy się do tego, jak duży może być plik, i zostaje taki, jaki jest. Czaty są tylko czytane, nigdy niezmieniane. W czacie, który tylko planuje, pokazuje zmianę i niczego nie zapisuje. Jeśli plik zmienił się, gdy karta była otwarta, nic nie zostaje zapisane, a odpowiedź o tym mówi. Prośba zbyt duża dla niego kończy się „Ask again as Agent”. Odpowiedź jest oznaczona „Assistant” wraz z tym, jak się skończyła.
  Obok Assistant w menu (na telefonie pod nim) wybierasz największą liczbę wywołań, jaką może zająć jedna wiadomość: 1-2 (domyślnie), 2-3, 3-5 albo 5-7. Większy budżet pozwala długiej zmianie iść krokami, wciąż z jednym Apply na końcu. Jeśli wywołania skończą się wcześniej, dostajesz to, co już zrobione, do zastosowania, a odpowiedź mówi, by wybrać więcej wywołań albo zapytać ponownie o resztę.
- **Agent** (wiele wywołań) pracuje w Twoim obszarze roboczym: czyta, zmienia i sprawdza pliki, aplikacje i ustawienia.

Ostatni wybór zostaje we wszystkich czatach, dopóki go nie zmienisz.

W projekcie nowy czat zaczyna się od modelu i rozumowania, które ostatnio wybrałeś w tym projekcie.

Obok modelu mały znacznik mówi, gdzie działa: „On this machine” (model na Twoim komputerze albo w sieci domowej) lub „Cloud” (u dostawcy, przez internet). Jeśli lista modeli nie mówi, gdzie działa model, znacznik mówi „Not known”. Na telefonie ten sam wiersz jest na dole arkusza modelu.

Pod każdą odpowiedzią jeden wiersz mówi, ile ona kosztowała, na przykład „2 model calls · 6 tool calls · 12.0k tok”. Stuknij go, aby zobaczyć szczegóły. Liczby tokenów pochodzą od samego dostawcy; to, jak wejście dzieli się na prompt, narzędzia, wcześniejsze zadania i wyniki narzędzi, to szacunek Molfara. Jeśli dostawca nie podał liczb, wiersz mówi „usage not reported” zamiast 0. Inspektor promptów oznacza szybkie odpowiedzi i prośby Assistant i pokazuje je przy czacie, do którego należą.

## Tryb

Wybór uprawnień w tym wierszu (tarcza) decyduje, co może robić bez pytania. Każdy czat zachowuje własny wybór; nowy czat zaczyna od Twojego ostatniego.

- **Works on its own** najpierw planuje duże zmiany, potem edytuje i uruchamia polecenia.
- **Asks before commands** pomija krok planu i pokazuje każde polecenie powłoki do Twojej zgody.
- **Only plans** tylko czyta i planuje, niczego nie zmienia. Po planie „Apply proposal” przełącza na Works on its own i go wykonuje.

## Jak cofnąć

Pod odpowiedzią, która coś zmieniła, widzisz jeden wiersz, na przykład „Changed 3 files · memory +1 · 2 questions”, z „What changed” (lista plików, wpisów pamięci i umiejętności) i Undo. Undo najpierw pyta, a potem przywraca kod każdej aplikacji do stanu sprzed tego przebiegu i zapomina wpisy pamięci, które przebieg zapisał. Twoje czaty i przesłane pliki zostają. Umiejętność zapisana przez przebieg, wpis, który zastąpił starszy, albo wpis, który usunął („memory −1”), nie jest tam cofany; zmień je w Memory and skills. Ustawienia projektu aplikacji mają też Checkpoints: zapisane punkty kodu aplikacji, które Molfar robi, zanim ją zmieni. Możesz dodawać własne przyciskiem „Save checkpoint”, a Restore najpierw pyta. Każde przywrócenie samo jest zapisywane, więc można je cofnąć.

## Pamięć i umiejętności

„Memory and skills” jest w menu ⋯ u góry czatu. Otwiera się jako karty: About you and everything, po jednej karcie na każdy projekt, który ma pamięć, Skills, My commands (Twoje własne prompty z folderu poleceń), Templates i inspektor promptów; karta otwiera swój edytor, a Back wraca do kart. Pole wyszukiwania nad kartami przeszukuje całą pamięć. Pamięć trzyma to, co zachowuje między czatami; proponuje wpisy i zapisuje wpis tylko za Twoją zgodą. Poproś go, żeby o czymś zapomniał, a pokaże wpis z „Remove”, „Later” i „Keep”; tylko „Remove” go usuwa. Umiejętności to krótkie instrukcje do jednego rodzaju zadania; „New skill” pisze nową, a „Improve with Molfar” ją dopracowuje. Zobacz [[projects-and-chats]], aby poznać te przypisane do projektu.

### Inbox

Dzwonek u góry strony zbiera to, co na Ciebie czeka, z liczbą, gdy coś czeka. Karta proponująca wpis pamięci albo umiejętność ma trzy odpowiedzi: „Save”, „Later” i „Skip”. „Later” zostawia propozycję w Inboxie, tak samo jak kartę, na którą nikt nie odpowiedział, i podpowiedź, którą Molfar daje po długim zadaniu.

- Wpis pamięci można edytować przed zapisaniem. Umiejętność jest pokazana w całości albo jako diff, gdy zmienia umiejętność, którą już masz, i jest zapisywana dokładnie tak, jak ją widać. Aby ją zmienić, pomiń ją i powiedz Molfarowi, co poprawić.
- „Skip” jest zapamiętywane, więc Molfar nie wraca z tą samą propozycją. „Skip all” czyści listę.
- Czat, który skończył się, gdy byłeś w innym czacie, też czeka w Inboxie, z „Open” i „Dismiss”. Lista czatów oznacza go tak samo.

## Dobrze wiedzieć

- Małe lub darmowe modele: „Small-model mode” w Ustawieniach, Molfar wysyła krótszy prompt.
- Inspektor promptów (menu ⋯ u góry) pokazuje, co naprawdę wysłano do modelu. Jego suma z „≈” to własny szacunek silnika, liczony z zapasem; „in / out” to to, co policzył dostawca. Podgląd promptu w Roleplay liczy inną metodą, więc dla tego samego promptu pokazuje niższą liczbę.
- Długie czaty można zwinąć w podsumowanie przez „Compact conversation” lub `/compact`.
- Słowa użyte tutaj są wyjaśnione w [[glossary]].
