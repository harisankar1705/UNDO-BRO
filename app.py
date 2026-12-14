"""Minimal WSGI static file server for deploying UNDO MISSION on Render."""

import mimetypes
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")


def app(environ, start_response):
    raw_path = environ.get("PATH_INFO", "/")
    rel_path = "index.html" if raw_path in ("/", "") else raw_path.lstrip("/")
    safe_path = os.path.normpath(os.path.join(BASE_DIR, rel_path))

    if not safe_path.startswith(BASE_DIR) or not os.path.isfile(safe_path):
        start_response("404 Not Found", [("Content-Type", "text/plain")])
        return [b"404 Not Found"]

    mime, _ = mimetypes.guess_type(safe_path)
    with open(safe_path, "rb") as f:
        data = f.read()

    start_response("200 OK", [
        ("Content-Type", mime or "application/octet-stream"),
        ("Content-Length", str(len(data))),
    ])
    return [data]
