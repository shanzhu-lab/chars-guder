"""Save Guder's two posts from his blog to `source/`, each cut from its page.

    python -m tools.fetch

A post that has changed is written, and `FETCHED` of its parser set to today. One that has
not keeps its file and its day. Nothing is written unless both pages could be read.
`tools/diff.py` shows beforehand what would change.
"""

from __future__ import annotations

import re
import urllib.request
from datetime import date
from pathlib import Path

from guder import parse, signifika

from . import SOURCE, parser

PARSERS = {"etymographien.html": parse, "signifika.html": signifika}
START = '<div class="entry-content">'
END = "</div><!-- .entry-content -->"
DAY = re.compile(r'^FETCHED = "[\d-]+"$', re.MULTILINE)
TIMEOUT = 30


def download(url: str) -> str:
    try:
        with urllib.request.urlopen(url, timeout=TIMEOUT) as response:
            return response.read().decode("utf-8")
    except OSError as err:
        raise SystemExit(f"{url}: {err}") from err


def cut(page: str, url: str) -> str:
    """The post of a page, the one element of the page that Guder writes."""
    if page.count(START) != 1 or page.count(END) != 1:
        raise SystemExit(f"{url}: not one post in the page, whose layout has changed")
    return page[page.index(START) : page.index(END)] + "</div>\n"


def posts() -> dict[str, str]:
    """Both posts as they are on the blog now, by their file in `source/`."""
    return {
        name: cut(download(module.SOURCE_URL), module.SOURCE_URL)
        for name, module in PARSERS.items()
    }


def set_day(path: Path, day: date) -> None:
    text, n = DAY.subn(f'FETCHED = "{day}"', path.read_text(encoding="utf-8"))
    if n != 1:
        raise SystemExit(f"{path}: not one `FETCHED`")
    path.write_text(text, encoding="utf-8")


def main() -> int:
    parser(__doc__).parse_args()
    for name, post in posts().items():
        if post == (SOURCE / name).read_text(encoding="utf-8"):
            print(f"{name}: unchanged")
            continue
        (SOURCE / name).write_text(post, encoding="utf-8")
        set_day(Path(PARSERS[name].__file__), date.today())
        print(f"{name}: saved")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
