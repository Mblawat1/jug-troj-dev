# Jugger Trójmiasto

## Wydarzenia

1. Konfiguracja wydarzeń jest zarządzana na [Dysku Google](https://drive.google.com/drive/u/1/folders/0AIU0GURzSfVaUk9PVA). Strona pobiera plik JSON z Google Drive; jego identyfikator znajduje się w `activities.js`.
2. Logotypy wydarzeń są pobierane z [folderu z logami](https://drive.google.com/drive/folders/1EAz-Ix8TmKGHKdoKy9yXZB045vZyjXot). Nazwy plików muszą odpowiadać nazwom w polu `image` w JSON-ie, np. `logo_bykon.webp`.

## Galeria

1. Galeria pobiera zdjęcia z publicznego folderu Google Drive skonfigurowanego w `gallery.js`.
2. W Google Cloud włącz **Google Drive API** oraz **Maps Embed API**. Klucz API ustaw w `gallery-config.js` jako `window.JUGGER_DRIVE_API_KEY` i ogranicz go do używanych domen oraz API. Mapy w `index.html` korzystają z tego samego klucza.
3. Podczas testów lokalnych adres localhost musi być dozwolonym HTTP referrerem klucza. Użyj osobnego klucza deweloperskiego; nie zmieniaj ograniczeń klucza produkcyjnego.
4. Pliki i foldery na Dysku muszą być publicznie dostępne dla osób mających link. Przeglądarka korzysta z cache HTTP Google Drive dla pobranych miniatur.
