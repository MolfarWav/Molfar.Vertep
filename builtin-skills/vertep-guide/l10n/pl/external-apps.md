<!-- source: f3dcb085e166 -->
# Dostęp dla aplikacji zewnętrznych

Inna aplikacja AI na Twoim komputerze, na przykład Claude Desktop lub Claude Code, może czytać Twoje karty postaci z Molfar Vertep. Przydaje się, gdy chcesz omówić lub sprawdzić kartę tam, bez ręcznego kopiowania tekstów. Jest wyłączony, dopóki go nie włączysz. Aplikacja czyta, a jeśli na to pozwolisz, może poprosić o zmianę; sama niczego nie zmienia.

## Włączanie

1. Otwórz Ustawienia i wybierz **Serwery MCP**. Blok **Dostęp dla aplikacji zewnętrznych** widzi tylko administrator.
2. Zaznacz **Zezwalaj aplikacjom zewnętrznym na odczyt**.
3. Naciśnij **Dodaj aplikację**, nadaj jej nazwę, wybierz, jak długo trwa dostęp (1, 7, 30 lub 90 dni) i czy może czytać też lorebooki. Potem naciśnij ponownie **Dodaj aplikację**.
4. W sekcji **Konfiguracja** skopiuj tekst dla swojej aplikacji. Dla Claude Desktop dodaj go do jego pliku konfiguracyjnego i uruchom Claude Desktop ponownie. Dla Claude Code uruchom polecenie w terminalu.

Molfar Vertep musi działać, gdy druga aplikacja czyta. Obie działają na tym samym komputerze; telefon ani inny komputer nie mogą z tego korzystać.

## Co aplikacja może czytać

- Listę Twoich kart: nazwy i tagi.
- Pola karty, po kilka naraz.
- Wpisy lorebooków, jeśli na to pozwoliłeś.

Nigdy nie dostaje czatów, własnej księgi świata czatu, pamięci, nawyków, kluczy API ani Twoich plików.

## Pozwolić jej prosić o zmianę

Pod nazwą aplikacji jest osobny przełącznik, **Może prosić o zmiany w kartach**. Jest wyłączony dla każdej aplikacji, dopóki go nie zaznaczysz. Aplikacja może wtedy prosić o zmianę jednego pola tekstowego jednej karty naraz, na przykład scenariusza. Nazwa, tagi, powitania, lorebooki, nawyki, Dusza i obrazy pozostają poza zasięgiem.

1. Gdy aplikacja poprosi, na górnym pasku pojawia się przycisk **Zmiany do przejrzenia**. Tę samą listę otworzysz w Ustawieniach, **Serwery MCP**.
2. Przeczytaj zmianę: usunięte słowa są przekreślone, nowe podkreślone. Znaki, których nie widać, są pokazane jako kody, na przykład U+200B. Przeczytaj ją nawet wtedy, gdy to Ty o nią prosisz: aplikację mógł zmylić przeczytany tekst.
3. Naciśnij **Zastosuj tę zmianę**, **Odrzuć** albo **Odrzuć i zabroń tej aplikacji prosić**.

- Prośba czeka 30 minut, a aplikacja może mieć 3 oczekujące. Zamknięcie Molfar Vertep je usuwa.
- Jeśli karta zmieniła się po prośbie, nic nie zostaje zapisane i aplikacja musi poprosić ponownie.
- **Cofnij zmianę** przywraca stary tekst przez prawie godzinę po zastosowaniu.

## Zatrzymywanie

- **Usuń dostęp** obok nazwy aplikacji zatrzymuje ją od razu. Aby znów dać dostęp, dodaj aplikację od nowa.
- Odznaczenie **Zezwalaj aplikacjom zewnętrznym na odczyt** wstrzymuje wszystkie aplikacje i zachowuje listę.
- Dostęp kończy się też w swojej dacie.

Wiersz pokazuje, kiedy aplikacja ostatnio coś czytała.

## Koszt

Molfar Vertep nic za to nie pobiera i nie wywołuje żadnego modelu. Ale to, co czyta druga aplikacja, trafia do jej własnego dostawcy modelu, który może za to pobrać opłatę lub wliczyć to w Twój plan.

> Kierunek odwrotny, narzędzia, które wywołuje sam Molfar Vertep, to lista nad tym blokiem. Zobacz [[settings]].
