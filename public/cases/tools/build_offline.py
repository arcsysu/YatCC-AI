"""Rebuild the two optional single-case HTML downloads after editing their sources.

Usage: python3 tools/build_offline.py
The maintained entry pages always use separate local CSS, JavaScript and images.
"""
import base64
import mimetypes
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def bundle(source):
    folder = source.parent
    html = source.read_text(encoding="utf-8")
    html = html.replace('<html ', '<html data-bundle="standalone" ', 1)
    scripts = []

    def stylesheet(match):
        css = (folder / match[1]).read_text(encoding="utf-8")
        return "<style>\n" + css + "\n</style>"

    def script(match):
        code = (folder / match[1]).read_text(encoding="utf-8")
        scripts.append("<script>\n" + re.sub(r"</script", r"<\\/script", code, flags=re.I) + "\n</script>")
        return ""

    def picture(match):
        path = folder / match[1]
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        return 'src="data:' + mimetypes.guess_type(path.name)[0] + ';base64,' + data + '"'

    html = re.sub(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>', stylesheet, html)
    html = re.sub(r'<script\b[^>]*?\bsrc="([^"]+)"[^>]*>\s*</script>', script, html)
    html = re.sub(r'\bsrc="([^":]+\.webp)"', picture, html)
    html = html.replace("</body>", "\n".join(scripts) + "\n</body>")
    (folder / "offline.html").write_text(html, encoding="utf-8")

if __name__ == "__main__":
    bundle(ROOT / "hpc" / "demo.html")
    bundle(ROOT / "codegen" / "index.html")
    print("Rebuilt the HPC and code generation offline downloads.")
