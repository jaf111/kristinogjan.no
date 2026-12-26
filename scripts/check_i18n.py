"""Sjekker at språkfilene for forsiden henger sammen.

Kjøres i deploy-pipelinen før publisering:  python3 scripts/check_i18n.py site
- no-NB.json, pl-PL.json og en-GB.json skal ha nøyaktig de samme nøklene, uten tomme tekster.
- Hver nøkkel som brukes i index.html skal finnes i språkfilene, og omvendt.
- Den norske teksten i index.html skal være lik teksten i no-NB.json.
Bruker bare standardbiblioteket, så det trengs ingen installasjon.
"""

import json
import sys
from html.parser import HTMLParser
from pathlib import Path

SOURCE = "no-NB"
LANGS = [SOURCE, "pl-PL", "en-GB"]
# Nøkler som i18n.js setter selv, og som derfor ikke står som data-i18n i HTML-en.
META = {"meta.title", "meta.description"}


def squash(text):
    return " ".join(text.split())


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.texts = {}   # nøkkel -> sett med tekster fra siden
        self.open = None  # [nøkkel, biter] mens vi står inne i et merket element
        self.in_title = False
        self.title = ""
        self.description = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("name") == "description":
            self.description = attrs.get("content") or ""
        if tag == "title" and "data-i18n" not in attrs and not self.title:
            self.in_title = True
        if "data-i18n-aria-label" in attrs:
            self.texts.setdefault(attrs["data-i18n-aria-label"], set()).add(squash(attrs.get("aria-label") or ""))
        if "data-i18n" in attrs:
            self.open = [attrs["data-i18n"], []]

    def handle_data(self, data):
        if self.open:
            self.open[1].append(data)
        elif self.in_title:
            self.title += data

    def handle_endtag(self, tag):
        if self.open:
            key, parts = self.open
            self.texts.setdefault(key, set()).add(squash("".join(parts)))
            self.open = None
        if tag == "title":
            self.in_title = False


def main(root_arg):
    root = Path(root_arg).resolve()
    errors = []
    strings = {}
    for lang in LANGS:
        path = root / "i18n" / f"{lang}.json"
        try:
            strings[lang] = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as problem:
            errors.append(f"i18n/{lang}.json kan ikke leses: {problem}")
            strings[lang] = {}

    source = strings[SOURCE]
    for lang in LANGS:
        for key in sorted(set(source) - set(strings[lang])):
            errors.append(f"i18n/{lang}.json mangler nøkkelen {key}")
        for key in sorted(set(strings[lang]) - set(source)):
            errors.append(f"i18n/{lang}.json har nøkkelen {key}, som ikke finnes i {SOURCE}.json")
        for key, value in strings[lang].items():
            if not isinstance(value, str) or not value.strip():
                errors.append(f"i18n/{lang}.json: {key} er tom")

    page = Page()
    page.feed((root / "index.html").read_text(encoding="utf-8"))
    page.texts["meta.title"] = {squash(page.title)}
    page.texts["meta.description"] = {squash(page.description)}

    for key, texts in sorted(page.texts.items()):
        if key not in source:
            errors.append(f"index.html bruker nøkkelen {key}, som ikke finnes i {SOURCE}.json")
            continue
        for text in texts:
            if text != squash(source[key]):
                errors.append(f"index.html og {SOURCE}.json er ulike for {key}: «{text}» mot «{source[key]}»")
    for key in sorted(set(source) - set(page.texts) - META):
        errors.append(f"{SOURCE}.json har nøkkelen {key}, som ikke brukes i index.html")

    for error in errors:
        print(f"::error::{error}")
    if errors:
        return 1
    print(f"OK: {len(source)} tekster på {len(LANGS)} språk")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "site"))
