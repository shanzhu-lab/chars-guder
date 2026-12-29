"""Extract Andreas Guder's list of the 60 most important Signifika into JSON.

Source: his post, cut from the saved page, one table row per Signifikum. A row can hold
several forms, one per line (氵 / 水), each with its own name, count, examples
and radical number; group rows (Himmel, Mensch, …) sort the ones below them.
"""

from __future__ import annotations

import html as htmllib
import re

from guder import credit

SOURCE_URL = "https://blogs.fu-berlin.de/andreasguder-hanzi/die-60-wichtigsten-signifika-der-chinesischen-schrift/"
FETCHED = "2026-09-18"
SCHEMA = 1
WORK = "Die 60 wichtigsten Signifika der chinesischen Schrift"
CHANGES = (
    "his table taken apart into one entry per Signifikum and form, and the characters he names in "
    "brackets and the older forms his prose uses added."
)

CJK = re.compile(r"[㐀-䶿一-鿿⺀-⻿豈-﫿\U00020000-\U0002FA1F]")
BREVE = str.maketrans("ăĕĭŏŭ", "ǎěǐǒǔ")
ALIASES = {
    "艸": "艹",
    "糹": "纟",
    "訁": "讠",
    "飠": "饣",
    "釒": "钅",
    "⻌": "辶",
    "⻏": "阝",
    "⻖": "阝",
}


def lines(cell: str) -> list[str]:
    """A table cell -> its lines, tags stripped, entities decoded, ws normalized."""
    out = []
    for part in re.split(r"<br\s*/?>", cell, flags=re.IGNORECASE):
        s = htmllib.unescape(re.sub(r"<[^>]+>", "", part)).replace("\xa0", " ")
        s = re.sub(r"\s+", " ", s).strip()
        if s:
            out.append(s)
    return out


def number(s: str | None) -> int | None:
    m = re.search(r"\d+", s or "")
    return int(m.group()) if m else None


def cell(cells: list[list[str]], col: int, i: int, per_line: bool) -> str | None:
    """Line `i` of column `col`, or its only line where the row has one line per glyph."""
    if per_line and i < len(cells[col]):
        return cells[col][i]
    return cells[col][0] if cells[col] else None


def extract(page: str) -> list[dict]:
    table = page[page.index("<table") : page.index("</table>")]
    rows = [
        re.findall(r"<td[^>]*>(.*?)</td>", r, re.DOTALL)
        for r in re.findall(r"<tr.*?</tr>", table, re.DOTALL)
    ]
    out, group = [], None
    for row in rows:
        cells = [lines(c) for c in row] + [[]] * (8 - len(row))
        glyphs = [g for line in cells[0] for g in CJK.findall(line)]
        if not glyphs:
            if cells[3] and not (cells[2] or cells[4]):
                group = re.sub(r"\s*\(.*\)", "", cells[3][0])
            continue
        per_line = len(cells[0]) == len(glyphs)
        forms = []
        for i, g in enumerate(glyphs):
            if any(f["glyph"] == g for f in forms):
                continue
            forms.append(
                {
                    "glyph": g,
                    "name": (cell(cells, 2, i, per_line) or "").translate(BREVE)
                    or None,
                    "count": number(cell(cells, 5, i, per_line)),
                    "examples": CJK.findall(cell(cells, 6, i, per_line) or ""),
                    "radical": number(cell(cells, 7, i, per_line)),
                }
            )
        label = " / ".join(cells[3])
        out.append(
            {
                "id": len(out) + 1,
                "group": group,
                "meaning": re.sub(r"\s*\([^)]*\)", "", label).strip(),
                "forms": forms,
                "named": CJK.findall(label),
                "aliases": [a for a, g in ALIASES.items() if g in glyphs],
                "fields": re.sub(r"\s+", " ", " ".join(cells[4])).strip(),
            }
        )
    return out


def build(page: str) -> dict:
    """The page -> what `signifika.json` holds."""
    signifika = extract(page)
    meta = {
        "schema": SCHEMA,
        "source": SOURCE_URL,
        "fetched": FETCHED,
        "author": credit.AUTHOR,
        "license": credit.LICENSE,
        "notice": credit.notice(WORK, CHANGES),
        "count": len(signifika),
    }
    return {"meta": meta, "signifika": signifika}
