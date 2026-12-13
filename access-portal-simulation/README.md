# Access Portal — Security-Awareness Simulation

A two-page phishing-awareness exercise for **authorized internal testing only**.

- `login.html` — generic "Network Access Portal" asking for a **Network ID** and
  **Badge Number**. On submit it records the submission and sends the visitor to
  the access-denied page.
- `denied.html` — silent **"Access Denied"** page (no mention of the test, by design).
- `collector.py` — optional minimal receiver that writes submissions to `submissions.csv`.

No real organization's name, logo, or domain is used. Keep it that way unless you
are authorized to use your own internal branding.

## How tracking works

A static page cannot store a central log by itself, so each submission is sent as
JSON to a logging endpoint you run:

```
{ timestamp, recipientToken, networkId, badgeNo, page, userAgent, language, referrer }
```

- Set `LOG_ENDPOINT` near the top of the `<script>` in `login.html` to your
  collector URL (e.g. `http://your-host:8000/log`).
- While `LOG_ENDPOINT` is empty (`""`), submissions are kept only in the visitor's
  browser `localStorage` under `sim_submissions` — fine for a local test, useless
  for central tracking.
- `recipientToken` is read from the URL (`?id=`, `?rid=`, or `?u=`). Send each
  participant a unique link like `login.html?id=abc123` so you know **who** submitted
  without relying on what they typed.

## Run it locally

```bash
# 1. start the collector (writes submissions.csv next to it)
python3 collector.py            # http://0.0.0.0:8000

# 2. in login.html set:  var LOG_ENDPOINT = "http://localhost:8000/log";

# 3. serve the static files (any static server works)
python3 -m http.server 8080
# open http://localhost:8080/login.html?id=test01
```

## Handle the data responsibly

`submissions.csv` contains the Network IDs and badge numbers participants typed.
Treat it as sensitive:

- restrict who can read it,
- store it only for the engagement's agreed retention period, then delete it,
- debrief every participant after the exercise.

Run this only against a population you have written authorization to test.
