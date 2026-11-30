# D5: Working application and tests

| Deliverable | Where |
|---|---|
| Website URL | https://win-rift.vercel.app (the prediction form is on the hidden page, reached from the small gem in the footer) |
| Frontend code | [`web/`](../web) (plain HTML, CSS and JavaScript on Vercel; the form is `web/oracle.html` + `web/predict.js`) |
| Deployed API | https://aeason18--lol-win-predictor-fastapi-app.us-east.modal.run (FastAPI on Modal, code in [`api/`](../api)) |
| Postman collection with assertions | [`LoL Win Predictor - D5 deployed API.postman_collection.json`](LoL%20Win%20Predictor%20-%20D5%20deployed%20API.postman_collection.json) |
| Screenshots of passing calls | [`screenshots/`](screenshots) |
| Full test report | [`newman-report.html`](newman-report.html) (open in a browser) and [`newman-run.txt`](newman-run.txt) |

## Test run

Run on 30 November 2026 against the deployed API with Newman (Postman's command-line runner):
**10 requests, 34 assertions, 0 failures.**

| Request | Checks |
|---|---|
| `GET /health` | 200, status `ok`, model loaded, answers within 30 s (cold start) |
| `GET /pipeline-info` | 200, steps `team_diff -> scaler -> logreg`, 8 features, 6,527 training rows, CV AUC > 0.8 |
| `POST /predict` blue ahead | 200, response shape, probabilities in [0, 1] summing to 1, blue > 90%, diffs are blue minus red |
| `POST /predict` red ahead | same shape checks, red > 90%, negative kill diff |
| `POST /predict` even game, no first blood | same shape checks, 45-55%, missing first blood treated as 0.5 |
| `OPTIONS /predict` (browser CORS preflight) | 200, `Access-Control-Allow-Origin: *`, POST allowed, so the website can call it |
| `POST /predict` negative value | 422, error names `blue_kills` |
| `POST /predict` missing field | 422, type `missing` on `red_cs` |
| `POST /predict` wrong type | 422, error names `blue_towers` |
| `GET /does-not-exist` | 404 |

Screenshots:
1. `1-test-summary-34-of-34-passed.png`: report summary
2. `2-all-calls-passing-newman-cli.png`: every call, its status and each assertion
3. `3-all-10-requests-passed.png`: all 10 requests green in the report
4. `4-predict-blue-ahead-detail.png`: one `/predict` call with request body, response and its 5 passing tests

## Run it again

In Postman: Import the collection, then Run collection. Or from a terminal:

```
npx newman run "D5-site/LoL Win Predictor - D5 deployed API.postman_collection.json"
```

The API URL is the collection variable `base_url`.
