# klassrum

Digital klassrumsskärm för Täby Parkskolan.

`index.html` och `assets/` är det som visas på webben. De skapas från `src/` och ska inte ändras för hand.

## Ändra något

1. `npm install` (första gången)
2. Ändra i `src/`: utseendet finns i `styles.css`, verktygen i `widgets.jsx` och `more.jsx` (listan finns i `registry.js`), ikoner, foton och färger i `data.js` och färdiga tavlor i `starters.js`.
3. `npm run build`
4. Checka in både `src/`, `index.html` och `assets/`.

Sidan måste öppnas via en webbadress, till exempel `npx serve`. Det går inte att dubbelklicka på filen.

## Data

Mallar, incheckningar och exit tickets ligger i Firebase (`src/cloud.js`). Reglerna för vem som får läsa och skriva finns i `firestore.rules`. De gäller först när de klistras in i Firebase-konsolen under Firestore Database, Rules. Den öppna tavlan, med klasslistan, sparas i webbläsaren.

## Bildstöd

Bilderna i `assets/bildstod/` kommer från [ARASAAC](https://arasaac.org) och får bara användas icke-kommersiellt (CC BY-NC-SA). Se `assets/bildstod/LICENS.md`. Listan över bilder finns i `src/pictograms.js`.
