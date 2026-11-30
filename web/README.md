# Website (Vercel)

The project site: a static page (no build step) with the hero demo loop, download button, features,
the model, a live "Try it" form that calls the Modal API, and an About page.

| File | What it is |
|---|---|
| `index.html` | Home: hero video + download, demo, features, model, Try it, install steps |
| `about.html` | The project (problem, data and model, tech stack) and the team |
| `styles.css` | Green-crystal and gold-frame theme, matching the overlay's gem art |
| `site.js` | Header, mobile menu, scroll reveals, video playback |
| `predict.js` | Try it: input checks, `POST /predict`, loading, result and error states |
| `media/` | `hero-loop.mp4` (cut so its last frame blends into its first, for a seamless loop), `demo.mp4`, posters |
| `vercel.json` | Clean URLs and cache headers |

The API URL is at the top of `predict.js`. The download button links to the latest GitHub Release
(`releases/latest/download/LoLWinOverlay.exe`), so publishing a new release updates the site with no change here.

**Deploy:** on vercel.com, New Project → import `aeason18/lol-live-win-predictor` → Root Directory `web`,
Framework Preset "Other", no build command. Every push to `main` redeploys.

**Preview locally:** `py -m http.server 8000 --directory web`, then open http://127.0.0.1:8000.
