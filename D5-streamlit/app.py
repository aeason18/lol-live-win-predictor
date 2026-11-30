"""D5 - LoL Live Win Predictor app.

A Streamlit front end for the deployed FastAPI service (Modal).
Run with:  streamlit run app.py
"""
import requests
import streamlit as st

DEFAULT_API = "https://dvnzil--lol-win-predictor-fastapi-app.us-east.modal.run"
TIMEOUT_SECONDS = 60  # first request after idle can be slow while Modal wakes up

# (field suffix, label shown to the user, min, max, default blue, default red)
STATS = [
    ("level_sum", "Total champion levels (all 5 players)", 5, 90, 52, 49),
    ("cs", "Minions killed (CS)", 0, 1500, 310, 275),
    ("kills", "Kills", 0, 100, 5, 3),
    ("assists", "Assists", 0, 200, 9, 6),
    ("towers", "Towers destroyed", 0, 11, 2, 0),
    ("dragons", "Dragons taken", 0, 5, 1, 0),
    ("voidgrubs", "Void grubs taken", 0, 6, 2, 1),
]

st.set_page_config(page_title="LoL Live Win Predictor", page_icon="🎮", layout="centered")
st.title("LoL Live Win Predictor")
st.write(
    "Enter the game stats at the 15 minute mark. The app sends them to the "
    "deployed prediction service and shows each team's chance to win."
)

# ---------- sidebar: API address + health check ----------
with st.sidebar:
    st.header("Prediction service")
    api_url = st.text_input("API address", DEFAULT_API).rstrip("/")
    if st.button("Check service status"):
        try:
            with st.spinner("Contacting the service..."):
                r = requests.get(f"{api_url}/health", timeout=TIMEOUT_SECONDS)
            if r.ok and r.json().get("model_loaded"):
                st.success("Service is running and the model is loaded.")
            elif r.ok:
                st.warning(f"Service is up but the model is not loaded: {r.json()}")
            else:
                st.error(f"Service answered with status {r.status_code}.")
        except requests.exceptions.Timeout:
            st.error("The service did not answer in time. Try again in a few seconds.")
        except requests.exceptions.RequestException:
            st.error("Could not reach the service. Check the API address and your internet connection.")

# ---------- inputs ----------
st.subheader("Game stats at 15:00")
col_blue, col_red = st.columns(2)
col_blue.markdown("**Blue team**")
col_red.markdown("**Red team**")

values = {}
for key, label, lo, hi, d_blue, d_red in STATS:
    values[f"blue_{key}"] = col_blue.number_input(
        label, min_value=lo, max_value=hi, value=d_blue, step=1, key=f"blue_{key}"
    )
    values[f"red_{key}"] = col_red.number_input(
        label, min_value=lo, max_value=hi, value=d_red, step=1, key=f"red_{key}"
    )

first_blood = st.radio(
    "Who got first blood?",
    ["Blue team", "Red team", "Nobody yet"],
    horizontal=True,
)
if first_blood == "Blue team":
    values["blue_first_blood"] = 1
elif first_blood == "Red team":
    values["blue_first_blood"] = 0
# "Nobody yet": field is left out and the API treats it as neutral (0.5)

# ---------- call the API ----------
if st.button("Predict winner", type="primary"):
    try:
        with st.spinner("Asking the prediction service... the first request can take a few seconds."):
            resp = requests.post(f"{api_url}/predict", json=values, timeout=TIMEOUT_SECONDS)
    except requests.exceptions.Timeout:
        st.error("The service took too long to answer. It may be waking up, so try again in a few seconds.")
        st.stop()
    except requests.exceptions.RequestException:
        st.error("Could not reach the prediction service. Check the API address and your internet connection.")
        st.stop()

    if resp.status_code == 200:
        data = resp.json()
        blue = data["blue_win_probability"]
        red = data["red_win_probability"]
        st.subheader("Result")
        m1, m2 = st.columns(2)
        m1.metric("Blue team win chance", f"{blue:.1%}")
        m2.metric("Red team win chance", f"{red:.1%}")
        st.progress(min(max(blue, 0.0), 1.0))
        if abs(blue - red) < 0.05:
            st.info("This game looks very even.")
        else:
            leader = "Blue" if blue > red else "Red"
            st.success(f"{leader} team is favored.")
        with st.expander("What the model compared (blue minus red)"):
            st.json(data.get("diff_features", {}))
    elif resp.status_code == 422:
        st.error("The service rejected these inputs. Check that every number is filled in correctly.")
        with st.expander("Details"):
            st.json(resp.json())
    elif resp.status_code == 503:
        st.error("The prediction model is not loaded on the server right now. Try again later.")
    else:
        st.error(f"Unexpected response from the service (status {resp.status_code}).")
        with st.expander("Details"):
            st.code(resp.text)
