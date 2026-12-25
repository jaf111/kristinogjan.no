"""Sjekker at alle lokale lenker, bilder og stilark i HTML-filene finnes.

Kjøres i deploy-pipelinen før publisering:  python3 scripts/check_site.py site
Bruker bare standardbiblioteket, så det trengs ingen installasjon.
"""

import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ATTRS = {"href", "src"}
EXTERNAL = ("http://", "https://", "//", "mailto:", "tel:", "data:")


class Collector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name == "id" and value:
                self.ids.add(value)
            if name in ATTRS and value:
                self.refs.append(value)


def main(root_arg):
    root = Path(root_arg).resolve()
    errors = []
    pages = sorted(root.rglob("*.html"))
    if not pages:
        errors.append(f"Ingen HTML-filer i {root}")

    for page in pages:
        parser = Collector()
        parser.feed(page.read_text(encoding="utf-8"))
        rel = page.relative_to(root)

        for ref in parser.refs:
            if ref.startswith(EXTERNAL):
                continue
            parts = urlsplit(ref)
            if not parts.path:
                # Ren ankerlenke: må peke på en id på samme side
                if parts.fragment and parts.fragment not in parser.ids:
                    errors.append(f"{rel}: ankeret #{parts.fragment} finnes ikke")
                continue
            base = root if parts.path.startswith("/") else page.parent
            target = (base / parts.path.lstrip("/")).resolve()
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                errors.append(f"{rel}: {ref} finnes ikke")

    for error in errors:
        print(f"::error::{error}")
    if errors:
        return 1
    print(f"OK: {len(pages)} sider kontrollert")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "site"))
