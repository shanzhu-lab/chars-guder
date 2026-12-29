"""What is left to decide by eye once an entry is read or changed.

    python -m tools.check 8 51 330    these entries
    python -m tools.check             every entry

The build is the check: it stops on a glyph, quote or reading that is not in the prose, on
a key, role or form that is not allowed, and on a stroke the glyph does not have. This only
lists, and never fails. What it lists may be right as it stands, and much of it is.

- `warning`: a part that is the headword in another shape, a long glyph or a variant its
  header names (rules 5 and 6), a part of a part without the `form` of its `parent`
  (rule 7), a visible part with the glyph of one of Guder's (rule 9), a long quote.
- `by eye`, with ranks only: the pairs of `full`, `long` and `older`, and the glyphs of the
  paragraph no part holds.
"""

from __future__ import annotations

import re

from guder.parse import parse_long_forms

from . import load, parser

GLYPHS = ("full", "long", "older", "variant")
LONGEST_EVIDENCE = 90
SAYS = re.compile(
    r"trad\.|hist\.|historisch|einst|früher|Variante|häufig|selten|jap\.|auch"
)
CJK = "⺀-⿕㐀-鿿豈-﫿\U00020000-\U0003134f"


def variants(text: str, head: str) -> list[str]:
    """The headword in other shapes: its long forms, and every glyph in a bracket of its
    header that names another writing: 雕 „Raubvogel“ (hist. auch 鵰), 裤 (trad. Varianten:
    褲 袴). Only brackets before the first sentence ends count, and in them only what comes
    before a reference or a gloss. Some are parts as well (岸's 屵), so this only warns."""
    out = list(parse_long_forms(text, head))
    for m in re.finditer(r"\(([^()]*)\)", text):
        before = text[: m.start()]
        while re.search(r"\([^()]*\)", before):
            before = re.sub(r"\([^()]*\)", "", before)
        if set(re.findall(f"[{CJK}]", before)) != {head} or re.search(
            r"[“”\w]\.\s+[A-ZÄÖÜ„]", before
        ):
            continue
        inside = re.split(r"vgl\.|Nr\.|„", m.group(1))[0]
        if SAYS.search(inside):
            out += [
                g for g in re.findall(f"[{CJK}]", inside) if g != head and g not in out
            ]
    return out


def loose(text: str, head: str, comps: list[dict]) -> list[str]:
    """The glyphs of a paragraph that no part holds, for the reader to decide: a part left
    out, or a word, a comparison, a reference. Words (two glyphs or more) and glyphs a `Nr.`
    names (Nr.835良, 雨 (/yǔ/, Nr.928)) are left out, as are the headword and its long forms."""
    held = {head, *parse_long_forms(text, head)}
    for c in comps:
        if c.get("visible") or c.get("extra"):
            continue
        held |= {
            g for k in ("char", "parent", *GLYPHS) for g in (c.get(k) or "").split("/")
        } - {""}
        held |= set(re.findall(f"[{CJK}]", c.get("note") or ""))
    out = []
    for m in re.finditer(f"[{CJK}]+", text):
        g = m.group(0)
        if len(g) > 1 or g in held or g in out:
            continue
        if re.search(r"Nr\.\s?\d+\s*$", text[max(0, m.start() - 12) : m.start()]):
            continue
        if re.match(r"\s*\(?\s*(?:/[^/]*/\s*,?\s*)?Nr\.", text[m.end() : m.end() + 30]):
            continue
        out.append(g)
    return out


def check(entry: dict, parts: list[dict]) -> list[str]:
    """The warnings of one entry, `parts` as `entries.json` has them."""
    warnings = []
    text, head = entry["text"], entry["char"]
    at = f"Nr.{entry['rank']} {head}"
    guders = {
        g
        for p in parts
        if not p.get("visible") and not p.get("extra")
        for k in ("char", *GLYPHS)
        for g in (p.get(k) or "").split("/")
    } - {""}
    shapes = variants(text, head)
    for p in parts:
        g = p.get("char")
        here = f"{at} · {g or '∅'}"
        if p.get("visible"):
            if g in guders:
                warnings.append(
                    f"{here}: a visible part with the glyph of one of Guder's parts (rule 9)"
                )
            continue
        if p.get("extra"):
            continue
        if len(ev := p.get("evidence") or "") > LONGEST_EVIDENCE:
            warnings.append(
                f"{here}: evidence is {len(ev)} characters — shorten with …"
            )
        if g in shapes:
            warnings.append(
                f"{here}: the headword in another shape, as its header names it — "
                "a part only where Guder takes it apart so (rules 5 and 6)"
            )
        up = next(
            (
                q
                for q in parts
                if q is not p
                and p.get("parent")
                and p["parent"] in {q.get(k) for k in ("char", *GLYPHS)}
            ),
            None,
        )
        if up and up.get("form") and not p.get("form"):
            warnings.append(
                f"{here}: a part of {p['parent']} ({up['form']}) without `form` — "
                "does today's glyph have it after all (rule 7)?"
            )
    return warnings


def main() -> int:
    ap = parser(__doc__)
    ap.add_argument("ranks", type=int, nargs="*")
    a = ap.parse_args()
    entries, edits = load()
    todo = [e for e in entries if not a.ranks or e["rank"] in a.ranks]
    if missing := set(a.ranks) - {e["rank"] for e in todo}:
        raise SystemExit(f"no entry Nr.{', Nr.'.join(map(str, sorted(missing)))}")
    warnings = [w for e in todo for w in check(e, edits[e["rank"]]["parts"])]
    for w in warnings:
        print(f"warning  {w}")
    if a.ranks:
        ask = {
            "full": "the same part in another shape, today's glyph has `char`?",
            "long": "the part's own long form, not another character?",
            "older": "a glyph neither form has, Guder's role, meaning and reading?",
        }
        for k, q in ask.items():
            pairs = [
                f"Nr.{e['rank']} {p.get('char') or '∅'}/{p[k]}"
                for e in todo
                for p in edits[e["rank"]]["parts"]
                if p.get(k)
            ]
            if pairs:
                print(f"\nby eye (rule 6), `{k}`: {q}\n  {', '.join(pairs)}")
        left = []
        for e in todo:
            shapes = variants(e["text"], e["char"])
            if gs := loose(e["text"], e["char"], edits[e["rank"]]["parts"]):
                left.append(
                    f"Nr.{e['rank']} {e['char']}: "
                    + " ".join(f"{g} (variant)" if g in shapes else g for g in gs)
                )
        if left:
            print(
                "\nby eye: glyphs no part holds. A part left out, or a word, a comparison, a reference?\n"
                "A variant is the headword in another shape, a part only where Guder takes it apart so.\n  "
                + "\n  ".join(left)
            )
    n = sum(len(edits[e["rank"]]["parts"]) for e in todo)
    print(f"\n{len(todo)} entries, {n} parts: {len(warnings)} warnings to read by eye")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
