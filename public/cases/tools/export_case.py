"""Copy one self-contained case and point its peer links at a deployed atlas."""
import argparse
import json
import re
import shutil
from pathlib import Path
from urllib.parse import urljoin, urlsplit

TOOLS = Path(__file__).resolve().parent
CATALOG = json.loads((TOOLS / "catalog.json").read_text(encoding="utf-8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=[key for key in CATALOG if key != "atlas"])
    parser.add_argument("--atlas-url", required=True, help="Complete HTTP(S) URL of the atlas directory")
    parser.add_argument("--output", required=True, type=Path, help="A new output directory")
    args = parser.parse_args()
    base = urlsplit(args.atlas_url)
    if base.scheme not in {"http", "https"} or not base.netloc or base.query or base.fragment:
        parser.error("--atlas-url must be an HTTP(S) directory URL without a query or fragment")
    if args.output.exists():
        parser.error("Choose a new output directory to preserve existing files")
    base_url = args.atlas_url.rstrip("/") + "/"
    source = TOOLS.parent / CATALOG[args.case]["directory"]
    shutil.copytree(source, args.output)

    def external_peer(match):
        return 'href="' + urljoin(base_url, match[1]) + '"'

    for page in args.output.glob("*.html"):
        text = page.read_text(encoding="utf-8")
        # All peer links in the exported case go up exactly one level into the atlas.
        text = re.sub(r'href="\.\./([^"]*)"', external_peer, text)
        page.write_text(text, encoding="utf-8")
    print(f"Exported {args.case} to {args.output}")


if __name__ == "__main__":
    main()
