"""Show entries as someone who reads them needs them: the paragraph as patched, and the
parts `entries.json` has for it, one to a line.

    python -m tools.entry 8 51 330         these entries
    python -m tools.entry --unplaced       every entry with a part of today's glyph that has
                                           no place (`at`) or no strokes
    python -m tools.entry --since OLD.html every entry new or changed against an older save
                                           of the page, to read again
    python -m tools.entry 8 --glyphs       each glyph of the paragraph with its code point
    python -m tools.entry 8 --quote FROM [TO]
                                           the exact slice from FROM through TO, as a JSON
                                           string ready for `evidence`: rare glyphs, mixed
                                           quotation marks and missing spaces as they stand
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from guder import entries as entrieslib
from guder.parse import parse_source

from . import load, parser

CJK = re.compile(r"[㐀-䶿一-鿿豈-﫿⺀-⿕\U00020000-\U0002FA1F]")


def unplaced(edit: dict) -> list[dict]:
    """The parts of today's glyph without a place or without strokes. Some stay so: a part
    no stroke of the glyph can be told to be (生's 屮)."""
    return [
        p
        for p in edit["parts"]
        if not p.get("form")
        and not p.get("parent")
        and not p.get("extra")
        and (p.get("at") is None or not p.get("strokes"))
    ]


def block(e: dict, edit: dict | None) -> str:
    """An entry as text: its paragraph, and its parts as the file has them."""
    lines = [
        f"Nr.{e['rank']} {e['char']}"
        + (f" ({e['traditional']})" if e.get("traditional") else ""),
        e["text"],
    ]
    for p in (edit or {}).get("parts") or []:
        mark = "OHNE PLATZ  " if edit and any(p is q for q in unplaced(edit)) else ""
        lines.append(
            "  "
            + mark
            + entrieslib.inline({k: v for k, v in p.items() if k != "evidence"})
        )
    return "\n".join(lines)


def quote(text: str, rank: int, frm: str, to: str | None) -> str:
    start = text.find(frm)
    if start < 0:
        raise SystemExit(
            f"{frm!r} is not in Nr.{rank} — the paragraph may spell it differently"
        )
    end = start + len(frm)
    if to:
        at = text.find(to, end)
        if at < 0:
            raise SystemExit(f"{to!r} does not follow {frm!r} in Nr.{rank}")
        end = at + len(to)
    return json.dumps(text[start:end], ensure_ascii=False)


def since(old_page: Path) -> int:
    """The entries of the page that are new or whose prose changed against `old_page`. Both
    are read with the patches of `entries.json`; one that no longer matches the new page
    once stops this, and is set right by hand first."""
    new, edits = load()
    old = {
        e["rank"]: e for e in parse_source(old_page.read_text(encoding="utf-8"), edits)
    }
    todo = [
        e
        for e in new
        if e["rank"] not in old
        or (old[e["rank"]]["char"], old[e["rank"]]["text"]) != (e["char"], e["text"])
    ]
    if gone := sorted(set(old) - {e["rank"] for e in new}):
        print(f"no longer in the page: Nr.{', Nr.'.join(map(str, gone))}\n")
    if not todo:
        print("nothing new or changed")
        return 0
    for e in todo:
        print(block(e, edits.get(e["rank"])) + "\n")
    print(
        f"{len(todo)} entries to read (new: {[e['rank'] for e in todo if e['rank'] not in old]}; "
        f"changed: {[e['rank'] for e in todo if e['rank'] in old]})"
    )
    return 0


def main() -> int:
    ap = parser(__doc__)
    ap.add_argument("ranks", type=int, nargs="*")
    ap.add_argument("--unplaced", action="store_true")
    ap.add_argument("--since", type=Path, metavar="OLD.html")
    ap.add_argument("--glyphs", action="store_true")
    ap.add_argument("--quote", nargs="+", metavar=("FROM", "TO"))
    a = ap.parse_args()
    if a.since:
        return since(a.since)
    entries, edits = load()
    by_rank = {e["rank"]: e for e in entries}
    if missing := set(a.ranks) - set(by_rank):
        raise SystemExit(f"no entry Nr.{', Nr.'.join(map(str, sorted(missing)))}")
    if a.glyphs or a.quote:
        for rank in a.ranks:
            text = by_rank[rank]["text"]
            if a.quote:
                print(
                    quote(
                        text, rank, a.quote[0], a.quote[1] if len(a.quote) > 1 else None
                    )
                )
            else:
                print(
                    text
                    + "\n\n"
                    + "  ".join(
                        f"{g} U+{ord(g):04X}" for g in dict.fromkeys(CJK.findall(text))
                    )
                )
        return 0
    todo = [
        e
        for e in entries
        if e["rank"] in a.ranks or (a.unplaced and unplaced(edits[e["rank"]]))
    ]
    print("\n\n".join(block(e, edits[e["rank"]]) for e in todo))
    if a.unplaced:
        print(
            f"\n{len(todo)} entries, {sum(len(unplaced(edits[e['rank']])) for e in todo)} parts of today's glyph "
            "without a place or strokes"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
