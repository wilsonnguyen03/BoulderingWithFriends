"""A small local web page for labelling image pairs.

Each key press appends one line to the labels file, so progress is saved at
once and nothing is ever rewritten. If a pair is labelled twice (you went back
to fix it), the later line counts.

Usage (from the repo root, after python ml/make_pairs.py):
    python ml/label_server.py
then open http://127.0.0.1:8000 in a browser. Ctrl+C stops it.
"""

import csv
import json
import mimetypes
import threading
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

# ---- Config -----------------------------------------------------------------
PAIRS_PATH = Path("ml/labels/pairs.csv")
LABELS_PATH = Path("ml/labels/pair_labels.csv")
PAGE_PATH = Path("ml/label_page.html")
PORT = 8000

LABELS = ["same_photo", "same_wall", "different", "unsure"]
LABEL_COLUMNS = ["pair_id", "image_a", "image_b", "label", "labelled_at"]

# Requests run in parallel threads; only one at a time may use the labels file
LABELS_LOCK = threading.Lock()


def load_pairs():
    """Return {pair id: row} in the order the pairs should be shown."""
    with PAIRS_PATH.open(newline="", encoding="utf-8") as f:
        return {int(row["pair_id"]): row for row in csv.DictReader(f)}


def load_labels(pairs):
    """Return {pair id: label} from the labels file, later lines winning."""
    labels = {}
    if not LABELS_PATH.exists():
        return labels
    with LABELS_PATH.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            pair_id = int(row["pair_id"])
            pair = pairs.get(pair_id)
            # Guard against labels that belong to a different pairs file
            if pair is None or (pair["image_a"], pair["image_b"]) != (row["image_a"], row["image_b"]):
                raise SystemExit(f"Label for pair {pair_id} does not match {PAIRS_PATH}.")
            labels[pair_id] = row["label"]
    return labels


def save_label(pair, label):
    """Append one label to the file (writing the header if the file is new)."""
    LABELS_PATH.parent.mkdir(parents=True, exist_ok=True)
    old = LABELS_PATH.read_bytes() if LABELS_PATH.exists() else b""
    with LABELS_PATH.open("a", newline="", encoding="utf-8") as f:
        # If the last line has no newline (hand edit, interrupted write),
        # end it first so the new label does not join onto it
        if old and not old.endswith(b"\n"):
            f.write("\n")
        writer = csv.writer(f, lineterminator="\n")
        if not old:
            writer.writerow(LABEL_COLUMNS)
        writer.writerow([pair["pair_id"], pair["image_a"], pair["image_b"], label,
                         datetime.now().isoformat(timespec="seconds")])


def make_handler(pairs):
    """Build the request handler. It needs the pairs, so it is made in here."""

    class Handler(BaseHTTPRequestHandler):
        def send(self, content_type, body, status=200):
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def host_allowed(self):
            """Reply 403 and return False unless the request names this server.

            A malicious website can point its own domain name at 127.0.0.1
            ("DNS rebinding"). The browser then sends that domain as the Host.
            """
            if self.headers.get("Host") in (f"127.0.0.1:{PORT}", f"localhost:{PORT}"):
                return True
            self.send("text/plain", b"forbidden", 403)
            return False

        def do_GET(self):
            if not self.host_allowed():
                return
            url = urlparse(self.path)
            query = parse_qs(url.query)
            if url.path == "/":
                self.send("text/html; charset=utf-8", PAGE_PATH.read_bytes())
            elif url.path == "/state":
                # The page asks for this once, then keeps its own position
                with LABELS_LOCK:  # do not read while a label is being written
                    labels = load_labels(pairs)
                body = {"ids": list(pairs), "labels": labels}
                self.send("application/json", json.dumps(body).encode())
            elif url.path == "/image":
                # Only images listed in pairs.csv can be requested: the browser
                # sends a pair number and a side, never a file path
                try:
                    pair = pairs[int(query["pair"][0])]
                    path = Path(pair[{"a": "image_a", "b": "image_b"}[query["side"][0]]])
                except (KeyError, ValueError):
                    self.send("text/plain", b"not found", 404)
                    return
                self.send(mimetypes.guess_type(path.name)[0] or "image/jpeg", path.read_bytes())
            else:
                self.send("text/plain", b"not found", 404)

        def do_POST(self):
            if not self.host_allowed():
                return
            # Requiring JSON stops other websites from posting to this server
            if self.path != "/label" or self.headers.get("Content-Type") != "application/json":
                self.send("text/plain", b"not found", 404)
                return
            try:
                data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                pair = pairs[int(data["pair_id"])]
                label = data["label"]
                if label not in LABELS:
                    raise ValueError(label)
            except (KeyError, ValueError, TypeError):
                self.send("text/plain", b"bad request", 400)
                return
            with LABELS_LOCK:
                save_label(pair, label)
            self.send("application/json", b"{}")

        def log_message(self, *args):  # keep the terminal quiet
            pass

    return Handler


def main():
    if not PAIRS_PATH.exists():
        raise SystemExit(f"{PAIRS_PATH} not found. Run python ml/make_pairs.py first.")
    pairs = load_pairs()
    done = load_labels(pairs)
    print(f"{len(done)} of {len(pairs)} pairs labelled.")
    print(f"Open http://127.0.0.1:{PORT}  (Ctrl+C to stop)")
    # 127.0.0.1 means only this computer can connect
    # Threading: an idle connection the browser opens early cannot block others
    server = ThreadingHTTPServer(("127.0.0.1", PORT), make_handler(pairs))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped. Labels are already saved.")


if __name__ == "__main__":
    main()
