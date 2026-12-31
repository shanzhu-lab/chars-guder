"""Write the data of the correction site, `site/static/data/`.

    python -m tools.site [--out DIR]

The site shows one entry at a time and lets a reader change everything `entries.json` says of
it. For each entry it gets one file, `entries/<Nr>.json`:

- `printed`: the prose as Guder printed it, which the `patch` is applied to,
- `readings`: the readings the parser cuts from the prose as patched, before `glosses`,
- `block`: the entry's block of `entries.json`, and `base`, the digest of it,
- `counts`: how many strokes each glyph of the entry has, where there are outlines.

`glyphs/<code point>.json` has the outlines of each such glyph, taken from the
chars-makemeahanzi build, whose notice and licenses go to `strokes/` beside them, and
`index.json` the list of the entries with the credits.
"""

from __future__ import annotations

import json
import os
import re
import shutil
from pathlib import Path

from guder import credit
from guder import entries as entrieslib
from guder.parse import CJK, FETCHED, SOURCE_URL, parse_source, printed

from . import ENTRIES, PAGE, ROOT, parser

GLYPH = re.compile(f"[{CJK}⺀-⿕]")
OWN = ("glosses", "readings")


def write(path: Path, payload) -> None:
    path.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )


def main() -> int:
    ap = parser(__doc__ or "")
    ap.add_argument("--out", type=Path, default=ROOT / "site" / "static" / "data")
    ap.add_argument(
        "--strokes",
        type=Path,
        default=os.environ.get("GUDER_STROKES"),
        help="strokes.json of a chars-makemeahanzi build",
    )
    a = ap.parse_args()
    if not a.strokes:
        ap.error("pass --strokes, or run inside `nix develop`, which sets it")

    strokes = json.loads(a.strokes.read_text(encoding="utf-8"))
    if strokes["meta"]["schema"] != 1:
        raise SystemExit(f"{a.strokes} is not schema 1 of chars-makemeahanzi")
    outlines = strokes["characters"]

    page = PAGE.read_text(encoding="utf-8")
    edits = entrieslib.load(ENTRIES)
    parsed = parse_source(
        page,
        {
            rank: {k: v for k, v in edit.items() if k not in OWN}
            for rank, edit in edits.items()
        },
    )
    as_printed = printed(page)

    if a.out.exists():
        shutil.rmtree(a.out)
    (a.out / "entries").mkdir(parents=True)
    (a.out / "glyphs").mkdir()

    drawn: set[str] = set()
    for e in parsed:
        block = edits[e["rank"]]
        glyphs = set(
            GLYPH.findall(
                as_printed[e["rank"]]
                + e["text"]
                + json.dumps(block, ensure_ascii=False)
            )
        )
        counts = {g: len(outlines[g]) for g in sorted(glyphs) if g in outlines}
        drawn.update(counts)
        write(
            a.out / "entries" / f"{e['rank']}.json",
            {
                "rank": e["rank"],
                "char": e["char"],
                "traditional": e["traditional"],
                "printed": as_printed[e["rank"]],
                "readings": e["readings"],
                "block": block,
                "base": entrieslib.digest(block),
                "counts": counts,
            },
        )
    for g in sorted(drawn):
        write(
            a.out / "glyphs" / f"{ord(g):x}.json",
            [stroke["outline"] for stroke in outlines[g]],
        )
    shutil.copytree(a.strokes.parent / "LICENSES", a.out / "strokes" / "LICENSES")
    shutil.copyfile(a.strokes.parent / "NOTICE.md", a.out / "strokes" / "NOTICE.md")
    write(
        a.out / "index.json",
        {
            "source": SOURCE_URL,
            "fetched": FETCHED,
            "author": credit.AUTHOR,
            "license": credit.LICENSE,
            "strokes": strokes["meta"]["notice"],
            "entries": [
                [
                    e["rank"],
                    e["char"],
                    e["traditional"],
                    e["pinyin"],
                    next((r["gloss"] for r in e["readings"] if r["gloss"]), None),
                ]
                for e in parsed
            ],
        },
    )
    print(f"{a.out}: {len(parsed)} entries, {len(drawn)} glyphs")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
