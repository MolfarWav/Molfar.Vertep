<!-- source: 6827b22e7288 -->
# Przenieś swoje czaty i graj na telefonie

Którą drogę wybrać, gdy chcesz mieć swoje czaty na telefonie, na innym komputerze lub w innej kopii Molfar Vertep. Te same pytania są w menu konta, „Telefon i inne urządzenia”.

## Która droga dla mnie?

- **Grać na telefonie, komputer zostaje włączony:** Otwórz Molfar Vertep z komputera na telefonie. Nic nie jest przenoszone.
- **Grać na telefonie z Androidem bez komputera:** Zainstaluj aplikację na Androida, potem użyj Synchronizacji.
- **Przenieść na inny komputer:** Użyj Synchronizacji.
- **Przejść z `Molfar-Vertep.bat` do programu komputerowego:** Program komputerowy przenosi twoje czaty do siebie.
- **Trzymać kopię na wypadek, gdyby coś się zepsuło:** Wyeksportuj plik kopii zapasowej.

## Na telefonie, gdy komputer jest włączony

1. Na komputerze otwórz Ustawienia, „Serwer” i włącz „Zezwól innym urządzeniom w mojej sieci”. Pojawi się kod QR.
2. Skieruj aparat telefonu na kod. Oba muszą być w tej samej sieci Wi-Fi.
3. Zaloguj się tym samym imieniem i hasłem.

To są te same czaty, więc to, co napiszesz na telefonie, od razu jest na komputerze. To działa też na iPhonie. Gdy komputer śpi lub Molfar Vertep jest zatrzymany, telefon nie może się z nim połączyć.

## Na telefonie z Androidem, bez komputera

1. Na telefonie zainstaluj aplikację na Androida: plik `.apk` ze strony wydań na GitHubie. Załóż w niej konto.
2. Na komputerze otwórz „Synchronizuj urządzenia” w menu konta, zaloguj się przez Google i naciśnij „Wyślij”.
3. Na telefonie otwórz „Synchronizuj urządzenia”, zaloguj się tym samym kontem Google i naciśnij „Pobierz”.

Od tej chwili naciskasz „Wyślij” tam, gdzie kończysz, i „Pobierz” tam, gdzie zaczynasz dalej. Dla iPhona nie ma aplikacji.

## Na inny komputer lub inną kopię na tym samym

1. W starej kopii otwórz „Synchronizuj urządzenia” i zaloguj się przez Google. Bez Google wybierz folder, do którego obie kopie mają dostęp: pendrive USB lub folder współdzielony.
2. Żeby zabrać też swoje klucze API, włącz je pod „Co podróżuje” i ustaw hasło. Inaczej wpisujesz klucze ponownie.
3. Naciśnij „Wyślij” i poczekaj, aż się skończy.
4. W nowej kopii załóż konto i otwórz „Mam już czaty gdzie indziej” na ekranie powitalnym. Podłącz to samo konto Google lub folder i naciśnij „Pobierz”.

Zrób krok 4, zanim zainstalujesz aplikacje w nowej kopii: wtedy nie pyta cię o nic. Jeśli pyta, którą wersję zostawić, wybierz „Weź zsynchronizowaną”. Stara kopia zachowuje wszystko. Po przeniesieniu każda kopia ma swoje własne nowe czaty, dopóki znów ich nie zsynchronizujesz.

## Z Molfar-Vertep.bat do programu komputerowego

Przy pierwszym uruchomieniu program komputerowy znajduje kopię, którą uruchamiasz przez `Molfar-Vertep.bat`, i proponuje przenieść jej czaty. Najpierw zatrzymaj tę kopię, potem wybierz „Move my chats”. Twoje konto, czaty, postacie, aplikacje, ustawienia i klucze przenoszą się do programu. Trafią do folderu, który wybrałeś przy instalacji aplikacji. Przy wielu czatach może to potrwać kilka minut, najdłużej, gdy folder jest na innym dysku. Okno pokazuje, ile już zrobiono.

Program sprawdza każdy plik i otwiera czaty w nowym miejscu. Dopiero potem czyści stare. Jeśli było ono na innym dysku, stara kopia trafia do Kosza jako folder o nazwie „Molfar Vertep old chats”. Opróżnij Kosz, gdy zobaczysz, że wszystko jest na miejscu. Jeśli coś pójdzie nie tak po drodze, twoje czaty zostają tam, gdzie były.

Po przeniesieniu `Molfar-Vertep.bat` otwiera te same czaty. Starsza jego wersja pokazuje pustego Molfar Vertep, dopóki się nie zaktualizuje.

Jeśli wybrałeś „Start empty” albo twoja kopia jest gdzie indziej, kliknij prawym przyciskiem ikonę przy zegarze i wybierz „Move chats here from another copy…”. Czaty, które program już ma, nie mieszają się z nowymi: zostają odłożone do osobnego folderu, a program pokazuje gdzie. Ta sama pozycja menu przywraca je z powrotem.

## Plik kopii zapasowej

Ustawienia, „Kopia zapasowa”, „Eksportuj profil” tworzy jeden plik. Mieści on profil do 512 MB. Większy, zwykle przez wiele obrazków, się nie mieści: użyj Synchronizacji.

Zobacz też [[devices]], [[desktop-app]].
