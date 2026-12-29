"""The parts of each glyph, as `entries.json` holds them, checked and written out.

Guder's Etymographien are not standardised, so the parts of a glyph are read from each
paragraph, not parsed, and kept by hand, one part to a line. A line
says all there is about the part: what Guder says of it, with a verbatim quote from the prose
as its `evidence`, what the review gave it, where it sits in the glyph (`at`) and which
strokes it has there (`strokes`).

`vet` checks a part against the prose as patched, and its strokes against the glyph's. A
part that does not check stops the build: this is the only check there is, and
`tools/check.py` only lists what is left to decide by eye. `expand` writes an entry's parts
out as the dataset has them (`docs/SCHEMA.md`).

A part of Guder's needs its `evidence`. One the review added (`extra`) and one that is only
seen in the glyph (`visible`) have none. A part of a part names the part it is in as its
`parent`.
"""

from __future__ import annotations

import re

ROLES = {"S": "signifikum", "P": "phonetikum", "K": "komponente"}
ROLE = re.compile(r"(K|S|P|SP|PS)\??")
FORMS = {"traditionell", "historisch", "japanisch"}
GUDER = ("full", "long", "older", "variant", "alternative", "meaning", "reading")
KEYS = (
    "char",
    "glyph",
    "as",
    "role",
    "review",
    "extra",
    "visible",
    "form",
    "full",
    "long",
    "older",
    "variant",
    "alternative",
    "from",
    "meaning",
    "reading",
    "note",
    "parent",
    "fold",
    "late",
    "at",
    "strokes",
    "trad",
    "in",
    "evidence",
)
TRAD = ("as", "at", "strokes")
OPERATORS = "⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻⿼⿽㇯⿾⿿"
PATH = re.compile(f"(?:[{OPERATORS}]\\d)*")
RANGES = re.compile(r"\d+(?:-\d+)?(?: \d+(?:-\d+)?)*")
ELISION = re.compile(r"\s*…\s*")


def paths(at: str | None) -> list[str] | None:
    """The paths of an `at`: „⿱0 ⿱1⿲0“ is two, „“ the whole glyph, None nowhere."""
    return None if at is None else at.split(" ")


def strokes(text: str | None) -> list[int] | None:
    """Stroke indices from their ranges: „0-2 5“ is [0, 1, 2, 5]."""
    if not text:
        return None
    out: list[int] = []
    for span in text.split(" "):
        a, _, b = span.partition("-")
        out += range(int(a), int(b or a) + 1)
    return out


def ranges(ks: list[int] | None) -> str | None:
    """The reverse of `strokes`."""
    if not ks:
        return None
    spans: list[list[int]] = []
    for k in ks:
        if spans and k == spans[-1][1] + 1:
            spans[-1][1] = k
        else:
            spans.append([k, k])
    return " ".join(str(a) if a == b else f"{a}-{b}" for a, b in spans)


def quoted(ev: str | None, text: str) -> bool:
    """Whether a quote stands in the prose character for character, piece by piece where an
    … cuts it short. Neither quotation marks nor spaces are made alike: the prose is quoted
    as the entry's `patch` leaves it (`tools/entry.py --quote`)."""
    pieces = [q for q in ELISION.split(ev or "") if q]
    return bool(pieces) and all(q in text for q in pieces)


def vet(p: dict, entry: dict, counts: dict[str, int]) -> str | None:
    """What is wrong with one part of `entry`, or None. `counts` are the strokes of the glyphs
    that have outlines, by glyph.

    The headword is a part of nothing but its long form (广 in 廣, 涂 in 塗), where there is
    one. A part the review added or one only seen in the glyph is not in the prose, so only
    its shape is checked.
    """
    text, head, long = entry["text"], entry["char"], entry.get("traditional")
    if unknown := set(p) - set(KEYS):
        return f"unknown keys {sorted(unknown)}"
    if not isinstance(p.get("role"), str) or not ROLE.fullmatch(p["role"]):
        return f"bad role {p.get('role')!r}"
    if p.get("form") is not None and p["form"] not in FORMS:
        return f"bad form {p['form']!r}"
    for k in ("review", "extra", "visible"):
        if k in p and p[k] is not True:
            return f"`{k}` is true or left out"
    char = p.get("char")
    if char is not None and (not isinstance(char, str) or len(char) != 1):
        return (
            "`char` must be one glyph — several are `char: null` with a `note` (rule 8)"
        )

    for where, at in (
        ("at", p.get("at")),
        ("trad.at", (p.get("trad") or {}).get("at")),
    ):
        if at is not None and (
            not isinstance(at, str)
            or not all(PATH.fullmatch(q) for q in at.split(" "))
            or len(set(at.split(" "))) != len(at.split(" "))
        ):
            return f"`{where}` {at!r} is not paths, none twice"
    trad = p.get("trad")
    if trad is not None and (
        not long or not isinstance(trad, dict) or set(trad) - set(TRAD)
    ):
        return "`trad` has `as`, `at` and `strokes`, where the entry has a traditional glyph"
    inside = p.get("in")
    if inside is not None and (not isinstance(inside, dict) or not inside):
        return "`in` maps a glyph to the part's strokes there, or to null"
    for where, glyph, ks in [
        ("strokes", head, p.get("strokes")),
        ("trad.strokes", long, (trad or {}).get("strokes")),
        *((f"in.{g}", g, ks) for g, ks in (inside or {}).items()),
    ]:
        if ks is None:
            continue
        if (
            not isinstance(ks, str)
            or not RANGES.fullmatch(ks)
            or strokes(ks) != sorted(set(strokes(ks) or []))
        ):
            return f"`{where}` {ks!r} is not stroke ranges in order"
        if glyph not in counts:
            return f"`{where}`: {glyph} has no outlines"
        if (strokes(ks) or [0])[-1] >= counts[glyph]:
            return f"`{where}` {ks!r}: {glyph} has {counts[glyph]} strokes"

    if p.get("visible"):
        if char is None or p.get("at") is None:
            return "a visible part has one glyph and its `at`"
        if p.get("evidence") and not quoted(p["evidence"], text):
            return "evidence not character-exact — copy it with tools/entry.py --quote"
        return None
    if p.get("extra"):
        return None if char is not None else "a part the review added has a glyph"

    if char is None:
        if not p.get("meaning"):
            return "null char without meaning"
    else:
        if char not in text:
            return "glyph not in prose"
        if char == head and (not long or p.get("parent") or p.get("form")):
            return "headword as its own component" + (
                "" if long else " (and no long form)"
            )
    if "glyph" in p and char is not None:
        return "`glyph` is the review's, for a part Guder gives by its meaning alone"
    if not quoted(p.get("evidence"), text):
        return "evidence not character-exact — copy it with tools/entry.py --quote"
    for k in ("full", "parent"):
        if p.get(k) and p[k] not in text:
            return f"`{k}` {p[k]!r} not in prose"
    for k in ("full", "long", "older", "variant"):
        if p.get(k) and p[k] == char:
            return f"`{k}` is the same glyph as `char`"
    for k in ("long", "older", "variant"):
        if p.get(k) and any(
            len(g) != 1 or g not in text
            for g in (p[k].split("/") if k == "variant" else [p[k]])
        ):
            return f"`{k}` {p[k]!r} not in prose"
    if p.get("reading") and any(f"/{r}/" not in text for r in p["reading"].split("/")):
        return f"reading /{p['reading']}/ not in prose"
    return None


def written(p: dict) -> dict:
    """A part as the dataset has it, without its place."""
    role = p["role"]
    out = {
        "char": p.get("char"),
        "roles": [ROLES[r] for r in role.rstrip("?")],
        "certain": not role.endswith("?"),
        "form": p.get("form") or "heute",
    }
    out.update({k: p[k] for k in GUDER if p.get(k)})
    if p.get("visible"):
        out["ids"] = paths(p["at"])
    out.update({k: p[k] for k in ("fold", "late", "glyph", "extra") if p.get(k)})
    return out


def kind(k: str | dict) -> dict:
    """An entry's type as the dataset has it: „會意+形聲“ is a 會意 that is `also` a 形聲, and
    `{"long": …, "short": …}` the type of the long form, and of the short one beside it."""
    of_long = isinstance(k, dict)
    main, _, also = (k["long"] if of_long else k).partition("+")
    out: dict = {"type": main}
    if of_long:
        out["long"] = True
    if also:
        out["also"] = also
    if of_long and k.get("short"):
        out["short"] = k["short"]
    return out


def expand(entry: dict, edit: dict, counts: dict[str, int]) -> list[str]:
    """Give one entry of the page what its block `edit` in `entries.json` says: `components`
    and `subcomponents`, where they sit (`ids`) and their strokes, its `kind`, `loan` and
    `picture`. Returns what does not check. One glyph is one part (rule 5a); a part without
    a glyph is never the same as another (弃's „Baby“ and „Korb“)."""
    at = f"Nr.{entry['rank']} {entry['char']}"
    errors, seen = [], set()
    for p in edit["parts"]:
        why = vet(p, entry, counts)
        k = (p.get("char"), p.get("full"), p.get("parent"))
        if not why and not p.get("extra") and p.get("char") is not None and k in seen:
            why = "glyph twice — one part with all its roles (rule 5a)"
        seen.add(k)
        if why:
            errors.append(f"{at} · {p.get('char') or '∅'}: {why}")
    if errors:
        return errors

    comps = [p for p in edit["parts"] if not p.get("parent")]
    subs = [p for p in edit["parts"] if p.get("parent")]
    long = entry.get("traditional")
    held = {
        f: [
            next(iter(p["in"])) if p.get("in") and p.get("form") == f else None
            for p in comps
        ]
        for f in ("historisch", "traditionell")
    }
    others = [g for g in dict.fromkeys(held["historisch"] + held["traditionell"]) if g]
    errors.extend(
        f"{at} · {p.get('char') or '∅'}: `in` {stray[0]} is the form of no older or long part"
        for p in comps
        if (stray := [g for g in p.get("in") or {} if g not in others])
    )

    entry["components"] = [written(p) for p in comps]
    of = {
        g: i
        for i, c in reversed(list(enumerate(comps)))
        for g in (
            c.get("char"),
            c.get("full"),
            c.get("long"),
            c.get("older"),
            c.get("variant"),
        )
        if g
    }
    placed: list[dict] = []
    for _ in range(len(subs)):
        for p in [
            p for p in subs if p["parent"] in of and not any(p is q for q in placed)
        ]:
            placed.append(p)
            if p.get("char"):
                of.setdefault(p["char"], of[p["parent"]])
    errors += [
        f"{at} · {p.get('char') or '∅'}: its parent {p['parent']} is no component"
        for p in subs
        if not any(p is q for q in placed)
    ]
    if errors:
        return errors
    if subs:
        entry["subcomponents"] = [
            {
                **written(p),
                "parent": p["parent"],
                "of": of[p["parent"]],
                "strokes": strokes(p.get("strokes")),
                "strokesLong": strokes((p.get("trad") or {}).get("strokes"))
                if long in counts
                else None,
            }
            for p in subs
        ]

    def trad(p: dict, k: str):
        """A part in the traditional glyph: there as its long form, else as itself, and
        where it sits today, unless its `trad` says otherwise."""
        t = p.get("trad")
        if t is None:
            return None
        if k in t:
            return t[k]
        at = t.get("at", p.get("at"))
        return (
            at
            if k == "at"
            else (p.get("long") or p.get("char"))
            if k == "as" and at is not None
            else None
        )

    ids: dict = {
        "slots": [paths(p.get("at")) for p in comps],
        "longSlots": [paths(trad(p, "at")) for p in comps] if long else None,
        "longGlyphs": [trad(p, "as") for p in comps] if long else None,
        "longIn": held["traditionell"],
        "histIn": held["historisch"],
        "glyphs": [p.get("as") for p in comps],
        "from": [p.get("from") or p.get("older") for p in comps],
    }
    entry["ids"] = {
        k: v
        for k, v in ids.items()
        if k in ("slots", "longSlots", "longGlyphs") or any(v)
    }
    entry["strokes"] = (
        [strokes(p.get("strokes")) for p in comps] if entry["char"] in counts else None
    )
    entry["strokesLong"] = (
        [strokes(trad(p, "strokes")) for p in comps] if long in counts else None
    )
    if inside := {
        g: [strokes((p.get("in") or {}).get(g)) for p in comps]
        for g in others
        if g in counts
    }:
        entry["strokesIn"] = inside
    entry["others"] = others
    if edit.get("kind"):
        entry["kind"] = kind(edit["kind"])
    for k in ("loan", "picture"):
        if edit.get(k):
            entry[k] = edit[k]
    return []


def read(entries: list[dict], edits: dict[int, dict], counts: dict[str, int]) -> None:
    """Give every entry of the page what `entries.json` says of it.

    An entry of the page that the file does not have, or one of the file's that the page
    does not have, stops the build: read the new entry (`tools/entry.py --since`).
    """
    ranks = {e["rank"] for e in entries}
    if missing := [e["rank"] for e in entries if e["rank"] not in edits]:
        raise SystemExit(
            f"entries.json: no entry Nr.{', Nr.'.join(map(str, missing))} — "
            "see `tools/entry.py --since`"
        )
    if gone := sorted(set(edits) - ranks):
        raise SystemExit(
            f"entries.json: Nr.{', Nr.'.join(map(str, gone))} is not in Guder's page"
        )
    errors = [why for e in entries for why in expand(e, edits[e["rank"]], counts)]
    if errors:
        raise SystemExit("parts that do not check:\n  " + "\n  ".join(errors))
