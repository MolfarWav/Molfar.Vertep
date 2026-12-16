<!-- source: d968d4067553 -->
# Dostęp dla aplikacji zewnętrznych

Inna aplikacja AI na Twoim komputerze, na przykład Claude Desktop lub Claude Code, może czytać Twoje karty postaci z Molfar Vertep. Przydaje się, gdy chcesz omówić lub sprawdzić kartę tam, bez ręcznego kopiowania tekstów. Jest wyłączony, dopóki go nie włączysz, i tylko czyta.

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

Nie może niczego zmienić. Nigdy nie dostaje czatów, własnej księgi świata czatu, pamięci, nawyków, kluczy API ani Twoich plików.

## Zatrzymywanie

- **Usuń dostęp** obok nazwy aplikacji zatrzymuje ją od razu. Aby znów dać dostęp, dodaj aplikację od nowa.
- Odznaczenie **Zezwalaj aplikacjom zewnętrznym na odczyt** wstrzymuje wszystkie aplikacje i zachowuje listę.
- Dostęp kończy się też w swojej dacie.

Wiersz pokazuje, kiedy aplikacja ostatnio coś czytała.

## Koszt

Molfar Vertep nic za to nie pobiera i nie wywołuje żadnego modelu. Ale to, co czyta druga aplikacja, trafia do jej własnego dostawcy modelu, który może za to pobrać opłatę lub wliczyć to w Twój plan.

> Kierunek odwrotny, narzędzia, które wywołuje sam Molfar Vertep, to lista nad tym blokiem. Zobacz [[settings]].
