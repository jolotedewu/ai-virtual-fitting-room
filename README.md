# AI Virtual Fitting Room

Aplikacja webowa z backendem Node.js i połączeniem z OpenAI Images API do edycji zdjęć.

## Wymagania
- Node.js 20+
- Klucz OpenAI API z dostępem do modeli GPT Image
- Rozliczenia/API billing skonfigurowane w projekcie OpenAI

## Uruchomienie lokalne
1. Rozpakuj projekt.
2. W terminalu, w katalogu projektu, uruchom `npm install`.
3. Skopiuj `.env.example` do `.env`.
4. W pliku `.env` ustaw `OPENAI_API_KEY=...` (nie wklejaj klucza do HTML ani do repozytorium).
5. Uruchom `npm start`.
6. Otwórz `http://localhost:3000`.

## Co jest podłączone
- `POST /api/edit`: przyjmuje zdjęcie i parametry, wywołuje `client.images.edit(...)`, zwraca PNG jako data URL.
- Model domyślny: `gpt-image-2.6-sunburst` (można zmienić przez `IMAGE_MODEL`).
- `GET /api/health`: sprawdza, czy serwer działa i czy klucz API jest skonfigurowany.

## Wdrożenie (np. Render)
1. Utwórz prywatne repozytorium Git i wypchnij zawartość tego katalogu.
2. W Render utwórz Web Service z repozytorium.
3. Build command: `npm install`; Start command: `npm start`.
4. Dodaj w panelu Render zmienne `OPENAI_API_KEY`, `IMAGE_MODEL`, `MAX_UPLOAD_MB`.
5. Wdróż usługę i otwórz wygenerowany adres HTTPS.

## Ważne
- Nie umieszczaj klucza API w `public/`, HTML, JavaScript po stronie klienta ani w publicznym repozytorium.
- To jest gotowy szkielet aplikacji do uruchomienia po dodaniu własnego klucza API. Nie zawiera klucza, hostingu ani opłaconego konta API.
- API może wymagać weryfikacji organizacji i odpowiedniego dostępu do modelu. Koszt generowania jest naliczany przez dostawcę API.
- Zachowanie twarzy, pozy i szczegółów zdjęcia jest celem promptu, ale generatywna edycja nie gwarantuje identyczności piksel po pikselu.
- W wersji publicznej zalecane jest dodanie logowania użytkowników, limitów kosztów, moderacji, polityki prywatności, usuwania danych i trwałego magazynu wyników.
