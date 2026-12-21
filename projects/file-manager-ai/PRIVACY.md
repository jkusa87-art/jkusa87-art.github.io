# Prywatność
Aplikacja prototypowa nie przesyła plików, nazw ani poleceń do serwerów i nie wymaga konta. Używa wyłącznie katalogów wybranych przez użytkownika, w ramach uprawnień systemu. Na Androidzie dostęp przez SAF; nie żąda INTERNET ani MANAGE_EXTERNAL_STORAGE. Wybrane ustawienia języka i motywu są zapisywane lokalnie. Uchwyty plików i polecenia asystenta są w pamięci sesji. Brak mikrofonu, usług online i telemetrii. W przyszłości osobna świadoma zgoda przed dołączeniem pliku do usługi AI.

Uwaga: dostawca dokumentów SAF wybrany przez użytkownika może sam synchronizować dane w ramach własnej usługi; aplikacja nie inicjuje samodzielnych połączeń sieciowych.


Sugestie aplikacji: po osobnym potwierdzeniu analizowane jest wyłącznie rozszerzenie jawnie wybranego pliku, bez odczytu jego zawartości. Adapter dostaje kategorię; sugestie są statycznymi identyfikatorami katalogu Paker. Opcjonalne uczenie (domyślnie wyłączone) liczy tylko prośby według kategorii w pamięci sesji, nie uruchomienia innych aplikacji. Zatrzymanie lub zamknięcie okna usuwa dane. Nie instalujemy ani nie otwieramy zewnętrznych aplikacji. Bez nowych uprawnień, transmisji, zapisu nazw lub historii.

Zestaw aplikacji zapisuje się wyłącznie na żądanie użytkownika w wybranym przez niego miejscu. Plik .pakerpack.json zawiera numer formatu oraz wybrane identyfikatory aplikacji z katalogu. Nie zawiera danych skanowania, liczników, nazw dokumentów, adresów pobierania ani ścieżek. Na Androidzie aplikacja prosi o lokalne miejsce zapisu. Na Windowsie wybrany folder może być synchronizowany przez inną usługę. Wyłączenie nauki usuwa liczniki sesji, a zapisane przez użytkownika zestawy pozostają na dysku do ręcznego usunięcia.
