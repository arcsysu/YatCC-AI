"""将可编辑的课程页面与本地素材打包为一个离线 HTML。仅使用 Python 标准库。"""

import base64
from html import escape
from html.parser import HTMLParser
import mimetypes
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "dist" / "YatCC_Lingnan_Creative_Studio.html"


class CourseAssets(HTMLParser):
    """记录需要内嵌的起始标签，保留 HTML 的正文、缩进和资源顺序。"""

    def __init__(self):
        super().__init__()
        self.replacements = []

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        attr = "href" if tag == "link" else "src"
        name = attrs.get(attr, "")
        if tag not in {"link", "script", "img"} or not name.startswith("courseassets/"):
            return

        path = ROOT / name
        if tag == "img":
            media_type, _ = mimetypes.guess_type(path.name)
            if not media_type or not media_type.startswith("image/"):
                raise ValueError(f"无法识别图片格式：{name}")
            data = base64.b64encode(path.read_bytes()).decode("ascii")
            attrs["src"] = f"data:{media_type};base64,{data}"
            html_attrs = " ".join(
                key if value is None else f'{key}="{escape(value, quote=True)}"'
                for key, value in attrs.items()
            )
            replacement = f"<img {html_attrs} />"
        elif tag == "script":
            script = path.read_text(encoding="utf-8")
            script = re.sub(r"</script", r"<\\/script", script, flags=re.IGNORECASE)
            # 源模板中已有 </script>，这里只替换开始标签。
            replacement = f"<script>\n{script}"
        elif attrs.get("rel") == "stylesheet":
            css = path.read_text(encoding="utf-8")
            media = attrs.get("media")
            media_attr = f' media="{escape(media, quote=True)}"' if media else ""
            replacement = f"<style{media_attr}>\n{css}</style>"
        else:
            raise ValueError(f"未定义此本地资源的打包方式：{name}")
        self.replacements.append((self.get_starttag_text(), replacement))


def main():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    assets = CourseAssets()
    assets.feed(html)
    assets.close()
    for original, replacement in assets.replacements:
        html = html.replace(original, replacement, 1)

    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_bytes(html.encode("utf-8"))
    print(f"已生成 {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
