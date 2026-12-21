# Ochrona AI by Paker – odświeżenie wyglądu (bez publikacji)

Motyw dopasowany do bieżącej strony PakerSoft: pomarańczowy akcent #f97316,
łupkowe powierzchnie #f8fafc / #020617, łagodne karty, własna grafika Paker.
Nowy pulpit skanowania na żądanie, liczniki pochodzące z rzeczywistych wyników
(nieznane do zakończenia skanu), czytelna tabela, informacje o niepełnej analizie.
Silniki i narzędzia pogrupowane w osobne przewijane karty.
Wszystkie akcje pozostają połączone z istniejącymi modułami. Nie zmieniono silników,
uprawnień, mechanizmów prywatności, aplikacji Android ani podpisów.
Polskie i angielskie nowe teksty, pozostałe języki zachowują istniejące etykiety z
angielskim fallbackiem nowych opisów. Nadal beta, nie pełna ochrona w tle.
Windows CI uruchamia rzeczywiste okno programu w izolowanym profilu, robi zrzuty
tylko obszaru klienta oraz sprawdza nieszkodliwy skan i przełączanie wyglądu.
Nie ma automatycznego wydania. Uruchomienie ze źródeł: run-windows.cmd lub
`py -3.12 -m desktop.app` z katalogu projektu.
