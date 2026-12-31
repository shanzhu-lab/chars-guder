"""`entries.json`: everything added to Guder's page, by Nr., in one file kept by hand.

An entry holds, each only where it has any:

- `char`: the headword, which checks the Nr.
- `patch`: the slips in his prose set right, pairs of [as printed, as meant] (`parse.py`)
- `glosses`: the gloss of a reading, by its pinyin, where the parser cannot cut it
- `readings`: a reading he gives later in the prose than the header, as [pinyin, gloss]
- `kind`: the type of glyph, „形聲“ or „會意+形聲“, or `{"long": …, "short": …}` where it is
  the long form's
- `loan`, `picture`: what a borrowed glyph first wrote, and what a pictogram shows
- `parts`: its parts, one to a line, each with all that is said of it (`parts.py`)

The file is written one key to a line and one part to a line (`dump`), so that a fix shows
as the line it changes. `tools/format.py` rewrites it that way.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from .parts import KEYS as PART_KEYS

KEYS = ("char", "patch", "glosses", "readings", "kind", "loan", "picture", "parts")


def load(path: Path) -> dict[int, dict]:
    """The entries by rank. Stops on a key no entry has."""
    raw = json.loads(path.read_text(encoding="utf-8"))
    for nr, entry in raw.items():
        if unknown := set(entry) - set(KEYS):
            raise SystemExit(f"{path.name}: Nr.{nr} has unknown keys {sorted(unknown)}")
        if "char" not in entry or "parts" not in entry:
            raise SystemExit(f"{path.name}: Nr.{nr} needs `char` and `parts`")
    return {int(nr): entry for nr, entry in raw.items()}


def digest(entry: dict) -> str:
    """What names one state of an entry: a correction says which state it was made from."""
    text = json.dumps(entry, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def inline(value) -> str:
    return json.dumps(value, ensure_ascii=False)


def dump(entries: dict[int, dict]) -> str:
    """The file's text: the entries in rank order, their keys in the order of `KEYS`."""
    blocks = []
    for rank in sorted(entries):
        entry = entries[rank]
        lines = []
        for key in KEYS:
            if key not in entry:
                continue
            value = entry[key]
            if key == "parts" and value:
                items = ",\n".join(
                    "    "
                    + inline({k: item[k] for k in (*PART_KEYS, *item) if k in item})
                    for item in value
                )
                lines.append(f"{inline(key)}: [\n{items}]")
            else:
                lines.append(f"{inline(key)}: {inline(value)}")
        blocks.append(f"{inline(str(rank))}: {{" + ",\n  ".join(lines) + "}")
    return "{\n" + ",\n".join(blocks) + "\n}\n"
