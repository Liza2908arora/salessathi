"""Shared fixtures: a fake business-website server and a fake Serper server."""
import datetime as dt
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest

THIS_YEAR = dt.date.today().year

GOOD = f"""<html><head><title>Good Clinic</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><h1>Good Clinic</h1><a href="/book">Book an appointment</a>
<form action="/contact"><input name="q"></form>
<p>Some words about our services and doctors, repeated so the page is not empty. {"word " * 60}</p>
<footer>&copy; {THIS_YEAR} Good Clinic</footer></body></html>"""

BAD = f"""<html><head><title>Old Clinic</title></head>
<body><h1>Old Clinic</h1><a href="https://facebook.com/oldclinic">Follow us on Facebook</a>
<p>We are a clinic. Call us to know more. {"word " * 60}</p>
<footer>Copyright 2015 Old Clinic</footer></body></html>"""

PAGES = {"/": (200, BAD), "/good/": (200, GOOD), "/bad/": (200, BAD), "/gone/": (404, "nope"),
         "/forbidden/": (403, "no"), "/blocked/": (200, GOOD)}


class SiteHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/robots.txt":
            body, status = "User-agent: *\nDisallow: /blocked/\n", 200
        else:
            status, body = PAGES.get(self.path, (404, "not found"))
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(body.encode())

    def log_message(self, *args):
        pass


class SerperHandler(BaseHTTPRequestHandler):
    """Mimics the parts of Serper we use: POST /maps and POST /search with X-API-KEY."""

    def do_POST(self):
        payload = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        self.server.calls.append({"path": self.path, "key": self.headers.get("X-API-KEY"), "json": payload})
        if self.headers.get("X-API-KEY") != "test-key":
            return self._reply(403, {"message": "Unauthorized"})
        site = self.server.site_base
        first_page = payload.get("page", 1) == 1
        if self.path == "/maps":
            places = [
                {"position": 1, "title": "Old Clinic", "address": "1 MG Road, Indore",
                 "phoneNumber": "0731-000000", "website": f"{site}/bad/", "category": "Dental clinic"},
                {"position": 2, "title": "Good Clinic", "address": "2 AB Road, Indore", "website": f"{site}/good/"},
                {"position": 3, "title": "Social Clinic", "address": "3 Palasia, Indore",
                 "website": "https://www.instagram.com/socialclinic"},
                {"position": 4, "title": "No Site Clinic", "address": "4 Vijay Nagar, Indore"},
                {"position": 5, "title": "Old Clinic", "address": "1 MG Road, Indore", "website": f"{site}/bad/"},
            ]
            return self._reply(200, {"places": places if first_page else []})
        if self.path == "/search":
            organic = [
                {"title": "Best Dental Clinics in Indore - Justdial", "link": "https://www.justdial.com/Indore/Dentists",
                 "snippet": "directory", "position": 1},
                {"title": "Search Result Clinic | Dental Care in Indore", "link": f"{site}/", "snippet": "x", "position": 2},
            ]
            return self._reply(200, {"organic": organic if first_page else []})
        return self._reply(404, {"message": "not found"})

    def _reply(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def _serve(handler):
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}"


@pytest.fixture(scope="session")
def site_base():
    server, url = _serve(SiteHandler)
    yield url
    server.shutdown()


@pytest.fixture
def fake_serper(site_base):
    server, url = _serve(SerperHandler)
    server.calls = []
    server.site_base = site_base
    server.base_url = url
    yield server
    server.shutdown()
