# Website (Vercel)

The project site: a static page (no build step) with the hero demo loop, download button, features,
the model, and an About page. The live prediction form is on `oracle.html`, which no menu links to: the only way in
is the small gem in the footer, and the page is marked `noindex`.

| File | What it is |
|---|---|
| `index.html` | Home: hero video + download, demo, features, model, install steps |
| `oracle.html` | Hidden page: the live prediction form (reached from the footer gem) |
| `about.html` | The project (problem, data and model, tech stack) and the team |
| `styles.css` | Green-crystal and gold-frame theme, matching the overlay's gem art |
| `site.js` | Header, mobile menu, scroll reveals, video playback |
| `predict.js` | The prediction form on `oracle.html`: input checks, `POST /predict`, loading, result and error states |
| `media/` | `hero-gameplay-v3.mp4` (the in-game part, with crossfades over each cut and its end blended into its start for a seamless loop), `demo.mp4`, posters |
| `vercel.json` | Clean URLs and cache headers |

The API URL is at the top of `predict.js`. The download button links to the latest GitHub Release
(`releases/latest/download/LoLWinOverlay.exe`), so publishing a new release updates the site with no change here.

**Deploy:** on vercel.com, New Project → import `aeason18/lol-live-win-predictor` → Root Directory `web`,
Framework Preset "Other", no build command. Every push to `main` redeploys.

**Preview locally:** `py -m http.server 8000 --directory web`, then open http://127.0.0.1:8000.

Media files are revalidated on every visit (`vercel.json`). If you replace a video, giving it a new name is still the
surest way to make every browser pick it up right away.
