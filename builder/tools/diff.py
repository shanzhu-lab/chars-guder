"""Show what is new or changed on Guder's blog against the posts in `source/`.

    python -m tools.diff

It writes nothing: `tools/fetch.py` saves the posts. A post is compared by its text, one
line per paragraph, entry or table row. A line that is only on the blog has a `+`, one that
is only in `source/` a `-`. An entry or a row that is in both has a `~`, and its words stand
as `[-before-]` and `{+now+}`, with the prose between them shortened. The prose is Guder's
as printed, without the patches of `entries.json`.
"""

from __future__ import annotations

import re
from difflib import SequenceMatcher

from guder.parse import ENTRY_BREAK, ENTRY_START, clean

from . import SOURCE, parser
from .fetch import posts

BLOCK_END = re.compile(
    r"</(?:p|h[1-6]|tr|li|figcaption|table|figure|blockquote|pre|div)>"
)
TOKEN = re.compile(r"\w+|\W")
CELL = " | "
CONTEXT = 30


def lines(post: str) -> list[str]:
    """The text of a post. Every word of it is in one of the lines."""
    pieces = (
        clean(piece.replace("</td>", CELL)).strip("| ")
        for block in BLOCK_END.split(post)
        for piece in ENTRY_BREAK.split(block)
    )
    return [line for line in pieces if line]


def key(line: str) -> str | None:
    """What a line is about, by which its two versions are found: the Nr. of an entry, or
    the first cell of a table row."""
    if m := ENTRY_START.match(line):
        return m.group().replace(" ", "")
    first, cell, _ = line.partition(CELL)
    return first if cell else None


def shorten(text: str, last: bool) -> str:
    """A stretch of unchanged prose, down to its two ends. The `last` of a line has no change
    after it, and keeps its beginning alone."""
    tail = 0 if last else CONTEXT
    if len(text) <= CONTEXT + tail + 1:
        return text
    return f"{text[:CONTEXT]}…{text[len(text) - tail :]}"


def words(old: str, new: str) -> str:
    """One line with the words that differ between its two versions marked."""
    a, b = TOKEN.findall(old), TOKEN.findall(new)
    out = []
    steps = SequenceMatcher(None, a, b, autojunk=False).get_opcodes()
    for i, (tag, a0, a1, b0, b1) in enumerate(steps):
        if tag == "equal":
            out.append(shorten("".join(a[a0:a1]), i == len(steps) - 1))
            continue
        if a1 > a0:
            out.append(f"[-{''.join(a[a0:a1])}-]")
        if b1 > b0:
            out.append(f"{{+{''.join(b[b0:b1])}+}}")
    return "".join(out)


def compare(old: str, new: str) -> list[str]:
    """The lines that differ between two versions of a post, in the order of the new one,
    then those the new one no longer has."""
    before, now = dict.fromkeys(lines(old)), dict.fromkeys(lines(new))
    gone = [line for line in before if line not in now]
    added = [line for line in now if line not in before]
    out = []
    for line in added:
        about = key(line)
        was = next((g for g in gone if about and key(g) == about), None)
        if was is None:
            out.append(f"+ {line}")
        else:
            gone.remove(was)
            out.append(f"~ {words(was, line)}")
    return out + [f"- {line}" for line in gone]


def main() -> int:
    parser(__doc__).parse_args()
    for name, post in posts().items():
        saved = (SOURCE / name).read_text(encoding="utf-8")
        found = compare(saved, post)
        if found:
            marks = [line[0] for line in found]
            counts = f"{marks.count('+')} new, {marks.count('~')} changed, {marks.count('-')} gone"
        else:
            counts = "unchanged" if post == saved else "the same text, in other markup"
        print("\n\n".join([f"{name}: {counts}", *found]) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
