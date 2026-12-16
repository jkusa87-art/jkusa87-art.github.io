# Banery w programach Paker

Wszystkie programy pobierają listę z `../banners.json` (nowa pojawia się od następnego uruchomienia lub po chwili).

Pozycja:

- `id` – skrót programu; program nie pokazuje sam siebie,
- `title`, `text.pl`, `text.en` – nazwa i hasło,
- `icon` – PNG 64×64 w tym folderze (np. `banner/reklama.png`),
- `image` – opcjonalnie grafika na cały pasek zamiast ikony i tekstu (PNG 640×80, pokazywana z wysokością 40),
- `url` – adres po kliknięciu (tylko https),
- `platforms` – gdzie pokazywać: `windows`, `android`, `linux`, `web`,
- `play` – adres w Sklepie Play; wydania ze Sklepu pokazują tylko pozycje z tym polem.

Grafiki muszą leżeć na tej stronie (programy nie pobierają obrazków z obcych adresów). PNG, do 200 kB.
