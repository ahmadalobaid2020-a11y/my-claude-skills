#!/usr/bin/env python3
"""
Minimal submission collector for the authorized security-awareness simulation.

It receives JSON POSTs from login.html, appends each one (plus the server-side
timestamp and source IP) to submissions.csv, and answers CORS preflight so the
static pages can post from any origin during an engagement.

Run:
    python3 collector.py            # listens on 0.0.0.0:8000
    python3 collector.py 9000       # custom port

Then set LOG_ENDPOINT in login.html to, e.g.:
    http://YOUR-HOST:8000/log

Use only within an engagement you are authorized to run. The CSV holds the
Network IDs and badge numbers participants typed — treat it as sensitive,
restrict access to it, and delete it when the engagement's retention period
ends.
"""
import csv
import json
import os
import sys
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

CSV_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "submissions.csv")
FIELDS = [
    "server_time", "client_time", "source_ip", "recipient_token",
    "network_id", "badge_no", "user_agent", "language", "referrer",
]


def append_row(row):
    new = not os.path.exists(CSV_PATH)
    with open(CSV_PATH, "a", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=FIELDS)
        if new:
            w.writeheader()
        w.writerow(row)


class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length) or b"{}")
        except (ValueError, json.JSONDecodeError):
            self.send_response(400)
            self._cors()
            self.end_headers()
            return

        row = {
            "server_time": datetime.now(timezone.utc).isoformat(),
            "client_time": data.get("timestamp", ""),
            "source_ip": self.client_address[0],
            "recipient_token": data.get("recipientToken", ""),
            "network_id": data.get("networkId", ""),
            "badge_no": data.get("badgeNo", ""),
            "user_agent": data.get("userAgent", ""),
            "language": data.get("language", ""),
            "referrer": data.get("referrer", ""),
        }
        append_row(row)
        print("[logged] {} id={} token={}".format(
            row["server_time"], row["network_id"] or "-", row["recipient_token"] or "-"))

        self.send_response(204)
        self._cors()
        self.end_headers()

    def log_message(self, *_):  # quieten default request logging
        pass


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    srv = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    print("Collector listening on http://0.0.0.0:{}/  (POST JSON to any path)".format(port))
    print("Writing to", CSV_PATH)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
