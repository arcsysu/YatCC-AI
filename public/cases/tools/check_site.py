"""Check local HTML links, media, and cross-workspace navigation using Python's standard library."""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
CATALOG = json.loads((ROOT / "tools/catalog.json").read_text(encoding="utf-8"))


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.references = []
        self.menu = []
        self.peers = []
        self.in_menu = False

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        classes = (data.get("class") or "").split()
        if data.get("id"):
            self.ids.add(data["id"])
        if tag == "nav" and "ws-menu" in classes:
            self.in_menu = True
        if tag == "a" and self.in_menu:
            self.menu.append((data["href"], data.get("aria-current")))
        if tag == "a" and "ws-peer" in classes:
            self.peers.append(data["href"])
        for attribute in ("href", "src", "poster"):
            if attribute in data:
                self.references.append(data[attribute])

    def handle_endtag(self, tag):
        if tag == "nav":
            self.in_menu = False


def main():
    pages = {}
    errors = []
    for filename in ROOT.rglob("*.html"):
        page = Page()
        page.feed(filename.read_text(encoding="utf-8"))
        pages[filename] = page

    for path, page in pages.items():
        for reference in page.references:
            url = urlsplit(reference)
            if url.scheme or url.netloc:
                continue
            target = (path.parent / unquote(url.path)).resolve() if url.path else path
            if not target.exists():
                errors.append(f"{path.relative_to(ROOT)} -> missing {reference}")
            elif url.fragment and target in pages and url.fragment not in pages[target].ids:
                errors.append(f"{path.relative_to(ROOT)} -> missing fragment {reference}")

    entries = [(ROOT / item["directory"] / "index.html").resolve() for item in CATALOG.values()]
    for entry in entries:
        page = pages[entry]
        menu = [(entry.parent / href).resolve() for href, _ in page.menu]
        active = [(entry.parent / href).resolve() for href, flag in page.menu if flag == "page"]
        if menu != entries or active != [entry]:
            errors.append(f"Wrong menu order or current item on {entry.relative_to(ROOT)}")
        actual = [(entry.parent / href).resolve() for href in page.peers]
        expected = [] if entry == entries[0] else [p for p in entries[1:] if p != entry]
        if actual != expected:
            errors.append(f"Asymmetric peer navigation on {entry.relative_to(ROOT)}")

    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {len(pages)} HTML files, local assets, and all four peer lists.")


if __name__ == "__main__":
    main()
