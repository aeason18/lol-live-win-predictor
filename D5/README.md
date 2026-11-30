# D5: Working application and tests

| Deliverable | Where |
|---|---|
| **Website URL** | https://win-rift.vercel.app. The live prediction form is at https://win-rift.vercel.app/oracle (also reached from the small gem in the footer). |
| **Frontend code** | [`frontend/`](frontend): plain HTML, CSS and JavaScript, deployed on Vercel. The prediction form is `oracle.html` + `predict.js`. This is a snapshot of [`web/`](../web), which is what Vercel deploys. |
| **Exported Postman collection with assertions** | [`postman/LoL Win Predictor - D5 deployed API.postman_collection.json`](postman): 10 requests, 34 assertions |
| **Screenshots of passing calls against the deployed API** | [`screenshots/postman/`](screenshots/postman) |
| Deployed API | https://aeason18--lol-win-predictor-fastapi-app.us-east.modal.run (FastAPI on Modal, code in [`api/`](../api)) |

## Postman tests

All 34 assertions pass against the deployed API, in the Postman Collection Runner and in Newman (Postman's command-line runner).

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

Screenshots in `screenshots/postman/`:
1. `1-postman-runner-34-of-34-passed.png`: Postman Collection Runner, all 10 calls and 34 tests passing
2. `2-newman-summary-34-of-34-passed.png`: Newman HTML report summary
3. `3-newman-all-calls-passing.png`: Newman run, every call with its status and assertions
4. `4-newman-all-10-requests-passed.png`: all 10 requests passing in the report
5. `5-newman-predict-call-detail.png`: one `/predict` call with request, response and its 5 passing tests

`postman/newman-report.html` is the full report (open it in a browser) and `postman/newman-run.txt` is the raw run log.

## Website states

The form uses example inputs (blue ahead, even game, red ahead, a close game) and shows the actual API result,
a loading state, and error states. Screenshots in `screenshots/website/`:
1. `1-result.png`: a real prediction from the deployed API (blue 95.9%)
2. `2-loading.png`: loading, with a note that the server may be waking up
3. `3-error-invalid-input.png`: input checked before sending (CS above 500)
4. `4-error-api-unreachable.png`: what users see if the API can't be reached (network failure simulated for the screenshot)

## Run the tests again

In Postman: Import the collection, then Run collection. Or from a terminal:

```
npx newman run "D5/postman/LoL Win Predictor - D5 deployed API.postman_collection.json"
```
