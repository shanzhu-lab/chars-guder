"""Build Andreas Guder's Etymographien into a structured dataset.

    build.py --strokes FILE --licenses DIR --out DIR
    build.py --out DIR                  inside `nix develop`, which knows both

Reads his two posts in `source/` and what `entries.json` adds to them, and writes

- `characters.json`, one entry per character, as `docs/SCHEMA.md` describes it,
- `signifika.json`, his list of the 60 most important Signifika,
- `NOTICE.md`, the source, author, license and changes of each file, and `LICENSES/`.

`--strokes` is `strokes.json` of a chars-makemeahanzi build, whose glyphs the strokes of
`entries.json` count in. `nix build` runs it with the build the flake pins, and writes
`schema/` beside it through the types crate. Stops on anything in `entries.json` that no
longer agrees with the prose or the glyphs. Standard library only.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
from pathlib import Path

from guder import credit, parts, signifika, strokes
from guder import entries as entrieslib
from guder.parse import FETCHED, SOURCE_URL, parse_source

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = 1
WORK = "the 2000+ Schriftzeichen-Etymographien"
CHANGES = (
    "his page taken apart into one entry per character, his slips (typos, spacing, hashtags) set "
    "right, the readings, components, their places and strokes, the kind of each glyph and the "
    "cross-references read from his prose and added beside it, and components, roles and kinds he "
    "does not give added by a review."
)
CORPUS = "Da Jun (2005), 193M-character frequency corpus"
IDS = {
    "source": "https://www.babelstone.co.uk/CJK/IDS.TXT",
    "date": "2025-06-27",
    "unicode": "16.0 (September 2024)",
    "author": "Andrew West (BabelStone)",
}
STROKES = "https://github.com/shanzhu-lab/chars-makemeahanzi"
CODE = ("MIT", "Apache-2.0")
KEYS = (
    "rank",
    "char",
    "traditional",
    "readings",
    "pinyin",
    "components",
    "subcomponents",
    "ids",
    "strokes",
    "strokesLong",
    "strokesIn",
    "kind",
    "loan",
    "picture",
    "refs",
    "text",
)


def write(path: Path, payload: dict, *, compact: bool) -> None:
    text = (
        json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        if compact
        else json.dumps(payload, ensure_ascii=False, indent=1)
    )
    path.write_text(text + "\n", encoding="utf-8")


def link(identifier: str) -> str:
    return f"[`{identifier}`](LICENSES/{identifier}.txt)"


def notice(characters: dict, signifika_: dict) -> str:
    """`NOTICE.md`, from the `meta` of both files."""
    files = []
    for name, meta, what, changes in [
        (
            "characters.json",
            characters,
            f"One entry for each of the {characters['count']} characters",
            CHANGES,
        ),
        (
            "signifika.json",
            signifika_,
            f"His list of the most important Signifika, {signifika_['count']} entries",
            signifika.CHANGES,
        ),
    ]:
        files.append(f"""\
## `{name}`

{what}, adapted from his page {meta["source"]}.

- Source: {meta["source"]}, saved on {meta["fetched"]}.
- Author: {meta["author"]}.
- License: {link(credit.LICENSE)}, {credit.LICENSE_URL}, the license of his blog.
- Changed by chars-guder, {credit.REPOSITORY}: {changes}
""")
    code = " or ".join(link(identifier) for identifier in CODE)
    return (
        "# Notice\n\n"
        + "\n".join(files)
        + f"""
The places of the parts (`ids`) were first found in BabelStone's IDS, {IDS["source"]} of {IDS["date"]},
by {IDS["author"]}, whose header says that IDS are facts, free to use without permission or attribution.
The strokes of the parts (`strokes`, `strokesLong`, `strokesIn`) are indices into the glyphs of {STROKES},
which is not part of this dataset.

## `schema/characters.schema.json` and `schema/signifika.schema.json`

The JSON Schema of each file, made from the types of {credit.REPOSITORY}.

- License: `MIT OR Apache-2.0`, {code}, the license of the code of {credit.REPOSITORY}.
"""
    )


def main() -> int:
    ap = argparse.ArgumentParser(
        description=(__doc__ or "").split("\n\n", maxsplit=1)[0]
    )
    ap.add_argument(
        "--strokes",
        type=Path,
        default=os.environ.get("GUDER_STROKES"),
        help="strokes.json of a chars-makemeahanzi build",
    )
    ap.add_argument(
        "--licenses",
        type=Path,
        default=os.environ.get("GUDER_LICENSES"),
        help="the folder of SPDX license texts",
    )
    ap.add_argument("--out", type=Path, required=True, help="the folder to write to")
    ap.add_argument(
        "--source",
        type=Path,
        default=ROOT / "source",
        help="the folder of Guder's posts",
    )
    ap.add_argument("--entries", type=Path, default=ROOT / "entries.json")
    a = ap.parse_args()
    if not a.strokes or not a.licenses:
        ap.error(
            "pass --strokes and --licenses, or run inside `nix develop`, which sets both"
        )

    edits = entrieslib.load(a.entries)
    signifika_ = signifika.build(
        (a.source / "signifika.html").read_text(encoding="utf-8")
    )
    entries = parse_source(
        (a.source / "etymographien.html").read_text(encoding="utf-8"), edits
    )
    parts.read(entries, edits, strokes.counts(a.strokes))

    meta = {
        "schema": SCHEMA,
        "source": SOURCE_URL,
        "fetched": FETCHED,
        "author": credit.AUTHOR,
        "license": credit.LICENSE,
        "notice": credit.notice(WORK, CHANGES),
        "count": len(entries),
        "corpus": CORPUS,
        "ids": IDS,
    }
    (a.out / "LICENSES").mkdir(parents=True, exist_ok=True)
    write(
        a.out / "characters.json",
        {
            "meta": meta,
            "characters": [{k: e[k] for k in KEYS if k in e} for e in entries],
        },
        compact=True,
    )
    write(a.out / "signifika.json", signifika_, compact=False)
    (a.out / "NOTICE.md").write_text(notice(meta, signifika_["meta"]), encoding="utf-8")
    for identifier in (credit.LICENSE, *CODE):
        name = f"{identifier}.txt"
        shutil.copyfile(a.licenses / name, a.out / "LICENSES" / name)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
