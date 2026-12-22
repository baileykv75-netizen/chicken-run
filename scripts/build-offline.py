#!/usr/bin/env python3
"""Produce one equivalent, network-free HTML file from the existing static game."""
from pathlib import Path
from base64 import b64encode
from html import escape
import re
import sys

root = Path(__file__).resolve().parent.parent
output = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "chicken-run-offline.html"

def read(ref):
    return (root / ref.split("?")[0]).read_text(encoding="utf-8")

def embed_asset(match):
    rel = match.group().split("?")[0]
    # External CSS uses ../assets from styles/; HTML and JS use ./assets.
    path = root / "assets" / rel.split("/assets/", 1)[1]
    mime = "audio/mpeg" if path.suffix.lower() == ".mp3" else "image/svg+xml"
    return "data:" + mime + ";base64," + b64encode(path.read_bytes()).decode("ascii")

def inline_script(match):
    return "<script>\n" + re.sub(r"(?i)</script", lambda _: r"<\/script", read(match[1])) + "\n</script>"

page = read("index.html")
page = re.sub(r'<link rel="stylesheet" href="([^"]+)"\s*/>', lambda m: "<style>\n"+read(m[1])+"\n</style>", page)
page = re.sub(r'<script src="([^"]+)"></script>', inline_script, page)
page = re.sub(r'\.\.?/assets/[\w/.-]+\.(?:svg|mp3)(?:\?v=[\w.-]+)?', embed_asset, page)
for forbidden in ('<script src=', 'rel="stylesheet"', './assets/'):
    if forbidden in page:
        raise SystemExit(f"Unpackaged resource: {forbidden}")
# Keep attribution when the single HTML is shared without its source or ZIP.
# A text-only template is inert and creates no visible UI or requests.
notice = escape(read("THIRD_PARTY_NOTICES.md"), quote=False)
body_end = page.lower().rfind("</body>")
if body_end < 0:
    raise SystemExit("Missing body close for offline notices")
page = page[:body_end] + '<template id="offlineThirdPartyNotices">' + notice + "</template>\n" + page[body_end:]
output.write_text(page, encoding="utf-8")
print(output)
