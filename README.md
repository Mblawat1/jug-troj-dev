# Jugger Trójmiasto

## Wydarzenia

1. Konfiguracja wydarzeń jest zarządzana na [Dysku Google](https://drive.google.com/drive/u/1/folders/0AIU0GURzSfVaUk9PVA). Strona pobiera plik JSON z Google Drive; jego identyfikator znajduje się w `activities.js`.
2. Logotypy wydarzeń są pobierane z [folderu z logami](https://drive.google.com/drive/folders/1EAz-Ix8TmKGHKdoKy9yXZB045vZyjXot). Nazwy plików muszą odpowiadać nazwom w polu `image` w JSON-ie, np. `logo_bykon.webp`.

## Galeria

1. Galeria pobiera zdjęcia z publicznego folderu Google Drive skonfigurowanego w `gallery.js`.
2. W Google Cloud włącz **Google Drive API** oraz **Maps Embed API**. Klucz API ustaw w `gallery-config.js` jako `window.JUGGER_DRIVE_API_KEY` i ogranicz go do używanych domen oraz API. Mapy w `index.html` korzystają z tego samego klucza.
3. Podczas testów lokalnych adres localhost musi być dozwolonym HTTP referrerem klucza. Użyj osobnego klucza deweloperskiego; nie zmieniaj ograniczeń klucza produkcyjnego.
4. Pliki i foldery na Dysku muszą być publicznie dostępne dla osób mających link. Przeglądarka korzysta z cache HTTP Google Drive dla pobranych miniatur.



## Indeks danych i odswiezanie

Galeria i wydarzenia korzystaja ze statycznego pliku `data/site-index.json`. GitHub Actions odswieza go codziennie o 04:17 UTC oraz na zadanie. Po zmianie indeks trafia do repozytorium i jest publikowany razem ze strona. Zdjecia oraz logotypy pozostaja na Dysku Google i sa pobierane dopiero jako potrzebne miniatury.

Aby wlaczyc aktualizacje:

1. W Google Cloud utworz osobny klucz API z wlaczonym **Google Drive API**. Ogranicz go do Google Drive API. Ograniczenie HTTP referrer nie zadziala w GitHub Actions; klucz bedzie uzywany wylacznie jako sekret workflow.
2. W ustawieniach repozytorium GitHub dodaj sekret Actions o nazwie `GOOGLE_DRIVE_API_KEY` z tym kluczem.
3. W zakladce **Actions** recznie uruchom workflow **Refresh Google Drive index**. Kolejne aktualizacje beda wykonywac sie codziennie.

Folder galerii, folder logotypow oraz plik wydarzen musza byc dostepne przez API dla tego klucza (obecnie sa publiczne). Generator nie wymaga dodatkowego hostingu ani platnego serwera. GitHub Actions i GitHub Pages wystarcza przy typowym uzyciu tej strony.
