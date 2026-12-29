"""How many strokes each glyph has, after the chars-makemeahanzi build.

The parts of `entries.json` name their strokes by index (`parts.py`), counted in the glyphs
of chars-makemeahanzi, the stroke outlines of Make Me a Hanzi. Only the count of each
glyph's strokes is read here, to check every index and to tell a glyph Make Me a Hanzi
lacks. The outlines themselves are not part of this dataset.
"""

from __future__ import annotations

import json
from pathlib import Path

SCHEMA = 1


def counts(path: Path) -> dict[str, int]:
    """How many strokes each glyph of `strokes.json` of a chars-makemeahanzi build has."""
    data = json.loads(path.read_text(encoding="utf-8"))
    schema = data.get("meta", {}).get("schema")
    if schema != SCHEMA:
        raise SystemExit(
            f"{path} holds schema {schema} of chars-makemeahanzi, and this build reads schema {SCHEMA}"
        )
    return {glyph: len(strokes) for glyph, strokes in data["characters"].items()}
