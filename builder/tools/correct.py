"""Fold the corrections of `corrections/` into `entries.json`.

    python -m tools.correct            fold every correction in, and delete its file
    python -m tools.correct --keep     fold them in and keep the files, to check a pull request
    python -m tools.correct --message  print the commit message of the fold, and change nothing

A correction is one file `corrections/<name>.json`, written by the correction site:

    {"correction": 1, "entry": 8, "base": "…", "block": {…}}

`block` is the entry's whole block as it is to be, and `base` the digest of the block it was
made from (`entries.digest`). A correction whose entry has changed since stops the fold, and
so does the second of two corrections of one entry: it is made again from the entry as it is.
The build checks the folded file as it checks any other.
"""

from __future__ import annotations

import json
from pathlib import Path

from guder import entries as entrieslib

from . import ENTRIES, ROOT, parser

FOLDER = ROOT / "corrections"
FORMAT = 1
KEYS = {"correction", "entry", "base", "block"}


def read(path: Path, edits: dict[int, dict]) -> dict:
    """One correction, checked against the entries as they are."""
    at = f"corrections/{path.name}"
    try:
        c = json.loads(path.read_text(encoding="utf-8"))
    except ValueError as why:
        raise SystemExit(f"{at} is not JSON: {why}") from None
    if not isinstance(c, dict) or set(c) != KEYS:
        raise SystemExit(f"{at} has `correction`, `entry`, `base` and `block`")
    if c["correction"] != FORMAT:
        raise SystemExit(f"{at} is not format {FORMAT} of a correction")
    rank, block = c["entry"], c["block"]
    if not isinstance(rank, int) or rank not in edits:
        raise SystemExit(f"{at}: no entry Nr.{rank}")
    if not isinstance(block, dict) or set(block) - set(entrieslib.KEYS):
        raise SystemExit(f"{at}: `block` has keys no entry has")
    if block.get("char") != edits[rank]["char"] or not isinstance(
        block.get("parts"), list
    ):
        raise SystemExit(f"{at}: `block` needs the `char` of Nr.{rank} and its `parts`")
    if not all(isinstance(p, dict) for p in block["parts"]):
        raise SystemExit(f"{at}: every part is an object")
    if c["base"] != entrieslib.digest(edits[rank]):
        raise SystemExit(
            f"{at}: Nr.{rank} has changed since the correction was made. "
            "Make it again from the entry as it is"
        )
    return c


def main() -> int:
    ap = parser(__doc__ or "")
    ap.add_argument("--keep", action="store_true", help="keep the files")
    ap.add_argument("--message", action="store_true", help="print the commit message")
    a = ap.parse_args()

    edits = entrieslib.load(ENTRIES)
    files = sorted(FOLDER.glob("*.json")) if FOLDER.is_dir() else []
    folded = []
    for path in files:
        c = read(path, edits)
        edits[c["entry"]] = c["block"]
        folded.append(c)

    if a.message:
        names = ", ".join(f"Nr.{c['entry']} {c['block']['char']}" for c in folded)
        print(f"fix(entries): fold the corrections of {names}")
        return 0
    if not folded:
        print("no corrections")
        return 0
    ENTRIES.write_text(entrieslib.dump(edits), encoding="utf-8")
    if not a.keep:
        for path in files:
            path.unlink()
    for c in folded:
        print(f"Nr.{c['entry']} {c['block']['char']} folded")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
