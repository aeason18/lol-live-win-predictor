// "Try the model": sends a 15:00 scoreboard to the live Modal API and shows the result,
// with loading and error states.
(function () {
  const API = "https://aeason18--lol-win-predictor-fastapi-app.us-east.modal.run";
  const TIMEOUT_MS = 60000; // the first call after the server has been idle can take ~20 s
  const SLOW_MS = 3500;

  // Same limits as the API's validation (api/app.py), so most mistakes are caught before sending.
  const STATS = [
    { key: "level_sum", label: "Champion levels", help: "Sum of all 5 players", max: 90 },
    { key: "cs", label: "CS", help: "Minions + monsters, whole team", max: 500 },
    { key: "kills", label: "Kills", max: 50 },
    { key: "assists", label: "Assists", max: 100 },
    { key: "towers", label: "Towers destroyed", max: 11 },
    { key: "dragons", label: "Dragons", max: 2 },
    { key: "voidgrubs", label: "Void grubs", max: 3 },
  ];
  const DIFF_LABELS = {
    level_sum_diff: "Level lead", cs_diff: "CS lead", kills_diff: "Kill lead", assists_diff: "Assist lead",
    towers_diff: "Tower lead", dragons_diff: "Dragon lead", voidgrubs_diff: "Void grub lead",
    blue_first_blood: "Blue first blood",
  };
  const PRESETS = {
    blue:  { level_sum: [55, 47], cs: [340, 260], kills: [7, 1], assists: [12, 2], towers: [3, 0], dragons: [1, 0], voidgrubs: [2, 0], fb: "1" },
    even:  { level_sum: [50, 50], cs: [300, 300], kills: [2, 2], assists: [4, 4], towers: [1, 1], dragons: [1, 1], voidgrubs: [1, 1], fb: "" },
    red:   { level_sum: [46, 54], cs: [255, 330], kills: [2, 8], assists: [3, 13], towers: [0, 2], dragons: [0, 1], voidgrubs: [0, 3], fb: "0" },
    close: { level_sum: [50, 49], cs: [305, 290], kills: [4, 3], assists: [6, 5], towers: [1, 1], dragons: [0, 2], voidgrubs: [3, 0], fb: "1" },
  };

  const form = document.getElementById("predict-form");
  if (!form) return;
  const rows = document.getElementById("stat-rows");
  const result = document.getElementById("result");
  const formError = document.getElementById("form-error");
  const button = document.getElementById("predict-btn");
  const status = document.getElementById("api-status");

  // ---- build the input rows ----
  for (const s of STATS) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${s.label}${s.help ? `<small>${s.help}</small>` : ""}</td>
      <td class="inp"><input class="num-input blue-in" type="number" inputmode="numeric" min="0" max="${s.max}" step="1"
          name="blue_${s.key}" aria-label="Blue ${s.label}" required></td>
      <td class="inp"><input class="num-input red-in" type="number" inputmode="numeric" min="0" max="${s.max}" step="1"
          name="red_${s.key}" aria-label="Red ${s.label}" required></td>`;
    rows.appendChild(tr);
  }

  function applyPreset(name) {
    const p = PRESETS[name];
    for (const s of STATS) {
      form.elements[`blue_${s.key}`].value = p[s.key][0];
      form.elements[`red_${s.key}`].value = p[s.key][1];
    }
    form.querySelector(`input[name="first_blood"][value="${p.fb}"]`).checked = true;
    clearErrors();
  }
  document.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => applyPreset(b.dataset.preset)));
  applyPreset("blue");

  // ---- validation ----
  function clearErrors() {
    formError.hidden = true;
    formError.textContent = "";
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  }

  function readForm() {
    const body = {};
    const problems = [];
    for (const s of STATS) {
      for (const side of ["blue", "red"]) {
        const el = form.elements[`${side}_${s.key}`];
        const raw = el.value.trim();
        const n = Number(raw);
        if (raw === "" || !Number.isInteger(n) || n < 0 || n > s.max) {
          el.setAttribute("aria-invalid", "true");
          problems.push(`${side === "blue" ? "Blue" : "Red"} ${s.label === "CS" ? "CS" : s.label.toLowerCase()} must be a whole number from 0 to ${s.max}.`);
        } else {
          body[`${side}_${s.key}`] = n;
        }
      }
    }
    const fb = form.querySelector('input[name="first_blood"]:checked').value;
    body.blue_first_blood = fb === "" ? null : Number(fb);
    return { body, problems };
  }

  // ---- rendering ----
  const pct = (x) => Math.round(x * 100);

  function renderLoading() {
    result.innerHTML = `
      <div class="loader" role="status">
        <img class="spin-gem pixel" src="assets/gem_clean.png" alt="">
        <div>Reading the scoreboard&hellip;</div>
        <div class="slow" hidden>The prediction server is waking up after being idle. This first call can take up to 20 seconds.</div>
      </div>`;
    return setTimeout(() => {
      const slow = result.querySelector(".slow");
      if (slow) slow.hidden = false;
    }, SLOW_MS);
  }

  function renderResult(data) {
    const blue = data.blue_win_probability;
    const red = data.red_win_probability;
    const blueFav = blue >= 0.5;
    const diffs = Object.entries(data.diff_features || {})
      .map(([k, v]) => `<dt>${DIFF_LABELS[k] || k}</dt><dd>${k === "blue_first_blood" ? (v === 1 ? "yes" : v === 0 ? "no" : "not yet") : (v > 0 ? "+" : "") + v}</dd>`)
      .join("");
    result.innerHTML = `
      <div style="width:100%">
        <div class="result-gem">
          <img class="pixel" src="assets/${blueFav ? "gem_clean" : "gem_cracked"}.png" alt="${blueFav ? "Clean" : "Cracked"} crystal">
          <div class="pct">${pct(blue)}<small>%</small></div>
        </div>
        <p class="result-caption">Blue side win chance &middot; <b>${blueFav ? "Blue" : "Red"} favoured</b></p>
        <div class="split-bar" role="img" aria-label="Blue ${pct(blue)} percent, red ${pct(red)} percent">
          <span class="b" style="width:${(blue * 100).toFixed(1)}%"></span><span class="r"></span>
        </div>
        <div class="split-labels"><span class="bl">Blue ${(blue * 100).toFixed(1)}%</span><span class="rl">Red ${(red * 100).toFixed(1)}%</span></div>
        <details class="diffs"><summary>What the model saw (blue minus red)</summary><dl>${diffs}</dl></details>
      </div>`;
  }

  function renderError(title, message) {
    result.innerHTML = `
      <div class="err" role="alert">
        <img class="pixel" src="assets/gem_cracked.png" alt="">
        <h4></h4>
        <p></p>
        <button type="button" class="btn btn-ghost btn-sm" data-retry>Try again</button>
      </div>`;
    result.querySelector("h4").textContent = title;
    result.querySelector("p").textContent = message;
    result.querySelector("[data-retry]").addEventListener("click", () => form.requestSubmit());
  }

  function setStatus(state, text) {
    status.dataset.state = state;
    status.querySelector(".txt").textContent = text;
  }

  // ---- API calls ----
  async function checkHealth() {
    setStatus("checking", "Waking up the prediction API…");
    try {
      const r = await fetch(`${API}/health`, { signal: AbortSignal.timeout?.(TIMEOUT_MS) });
      const j = await r.json();
      if (r.ok && j.model_loaded) setStatus("ok", "Prediction API online");
      else setStatus("down", "API is up, but the model isn't loaded");
    } catch {
      setStatus("down", "Prediction API unreachable right now");
    }
  }
  checkHealth(); // also warms the server up before the first prediction

  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    clearErrors();

    const { body, problems } = readForm();
    if (problems.length) {
      formError.textContent = problems.length === 1 ? problems[0] : `${problems[0]} (and ${problems.length - 1} more)`;
      formError.hidden = false;
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    busy = true;
    button.disabled = true;
    button.textContent = "Predicting…";
    form.setAttribute("aria-busy", "true");
    const slowTimer = renderLoading();
    const ctrl = new AbortController();
    const killTimer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

    try {
      const r = await fetch(`${API}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      let data = null;
      try { data = await r.json(); } catch { /* non-JSON error page */ }

      if (r.ok && data) {
        renderResult(data);
        setStatus("ok", "Prediction API online");
      } else if (r.status === 422) {
        const first = data?.detail?.[0];
        const field = first?.loc?.slice(-1)[0];
        renderError("Those numbers don't look right", first ? `${field}: ${first.msg}` : "The API rejected the input.");
      } else if (r.status === 503) {
        renderError("The model is offline", "The server is running but couldn't load the model. Please try again later.");
        setStatus("down", "API is up, but the model isn't loaded");
      } else {
        renderError("Something went wrong", `The API answered with status ${r.status}. Please try again.`);
      }
    } catch (err) {
      if (err.name === "AbortError") {
        renderError("The API took too long", "No answer after 60 seconds. The server may be starting up; try again in a moment.");
      } else {
        renderError("Couldn't reach the API", "Check your internet connection, or the server may be down. Try again in a moment.");
        setStatus("down", "Prediction API unreachable right now");
      }
    } finally {
      clearTimeout(slowTimer);
      clearTimeout(killTimer);
      busy = false;
      button.disabled = false;
      button.textContent = "Predict the winner";
      form.removeAttribute("aria-busy");
    }
  });
})();
