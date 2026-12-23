# Ledger — Installable Phone App (PWA)

Ledger is a **Progressive Web App (PWA)** — zero app-store approval needed, works completely **offline**, stores all your data privately on your phone, and installs right onto your home screen with its own app icon and full-screen layout.

## What's included
- `index.html` — Mobile-first app shell with bottom navigation bar & safe-area support
- `styles.css` — Offline Vanilla CSS with automatic Light / Dark / System themes
- `app.js` — Daily income/expense logger, quick-log templates, monthly budget planner (with 50/30/20 builder), charts, CSV export, and JSON backup/restore
- `manifest.webmanifest` — Home-screen app metadata & long-press shortcuts (*Record Expense*, *Record Income*, *Monthly Budget*)
- `sw.js` — Offline-first service worker so Ledger opens instantly even without data
- `icons/` — High-resolution Android, maskable, and iPhone icons

## Step 1 — Host over HTTPS (Free, takes ~60 seconds)

Phones require **HTTPS** before allowing home-screen app installation. Pick whichever is easiest:

### Option A: Netlify Drop (Fastest, no account coding needed)
1. Download `ledger-pwa.zip` and unzip it (or upload the `ledger-pwa` folder directly).
2. Open **https://app.netlify.com/drop** in your browser.
3. Drag and drop the `ledger-pwa` folder onto the page.
4. Netlify immediately gives you a private `https://....netlify.app` link — open that link on your phone!

### Option B: GitHub Pages
1. Push the contents of `ledger-pwa/` to a GitHub repository.
2. In the repo go to **Settings → Pages → Build and deployment → Deploy from a branch** (`main` / `/ (root)`).
3. Open your `https://<username>.github.io/<repo>/` URL on your phone.

## Step 2 — Install on your phone

### Android (Chrome)
1. Open your HTTPS Ledger link in **Chrome**.
2. Tap the **Install** button shown at the top of Ledger (or tap the **⋮ menu → Install app**).
3. Confirm **Install** — Ledger now appears on your home screen & app drawer, and long-pressing the icon gives shortcuts to log an expense or income!

### iPhone / iPad (Safari)
1. Open your HTTPS Ledger link in **Safari**.
2. Tap the **Share** button (square with arrow pointing up).
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add** — Ledger launches full-screen like a native app.

## Backups
Because all entries stay privately on your phone (`localStorage`), occasionally tap **Settings → Download JSON** to save a backup copy.
