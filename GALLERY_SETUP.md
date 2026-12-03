# Automatyczna galeria z Google Drive

Karuzela może pobierać aktualną listę zdjęć z folderu Drive przy każdym wejściu. Wymaga publicznego folderu i klucza Google Drive API.

1. W Google Cloud włącz **Google Drive API** i **Maps Embed API**. Dla Maps Embed API projekt musi mieć skonfigurowane billing; samo osadzanie map jest bezpłatne.
2. Ogranicz klucz do witryny `https://juggertrojmiasto.pl/*` (dodaj też `https://www.juggertrojmiasto.pl/*`, jeśli ta domena jest używana) oraz do Google Drive API i Maps Embed API.
3. Wklej klucz do `gallery-config.js` jako wartość `window.JUGGER_DRIVE_API_KEY`.

Przy testach lokalnych adres podglądu też musi być dozwolonym HTTP referrerem. Użyj osobnego klucza deweloperskiego ograniczonego do dokładnego adresu lokalnego; nie usuwaj ograniczeń klucza produkcyjnego.

Klucz w kodzie strony jest widoczny publicznie, dlatego ograniczenia witryny i API są ważne. Po jego ustawieniu lista zdjęć jest pobierana przy wejściu na stronę, także z podfolderów, a same zdjęcia przez adres miniatury Drive z parametrem `key`. Obrazy ładują się bezpośrednio w `<img>`, więc przeglądarka używa zwykłego cache HTTP Drive (obecnie 24 godziny), bez dodatkowego zapisu po stronie aplikacji. Mapy mają ten sam klucz bezpośrednio w adresach `iframe` w `index.html`.
