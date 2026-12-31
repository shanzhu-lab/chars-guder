"""Guder's page -> entries: rank, headword, traditional glyph, readings, cross-references, prose.

The post is one HTML file, cut from the saved page, where each character is one paragraph:

    <p>Nr.1 的 /de/ Verbindungswort … 白 (/bái/) … (Signifikum) … 勺 … (Phonetikum).</p>

Rank, headword, traditional variant, pinyin readings and Nr.X cross-references are parsed
structurally. The German prose is kept whole as `text`, its slips (typos, spacing, hashtags,
a wrong Nr.) set right by the entry's `patch` in `entries.json` before anything is parsed
from it. A reference it cannot read (`Nr,171`, `vgl. 919`) stops the build, as it would
otherwise be missing from `refs` unnoticed. A gloss the parser cannot cut is the entry's
`glosses`, a reading it cannot find its `readings`.
"""

from __future__ import annotations

import html as htmllib
import re

SOURCE_URL = (
    "https://blogs.fu-berlin.de/andreasguder-hanzi/2000-schriftzeichen-etymographien/"
)
FETCHED = "2026-10-17"
LONGEST_GLOSS = 90

CJK = r"㐀-䶿一-鿿豈-﫿\U00020000-\U0002FA1F"
CJK_CHAR = re.compile(f"[{CJK}]")
TONE = "āáǎàㄚăēéěèĕīíǐìĭōóǒòŏūúǔùŭǖǘǚǜ" + "ӗ"
PY_CHARS = "a-zA-Z" + TONE + "âêîôûüạẹịọụńňŋ·"
PINYIN = re.compile(rf"/\s*([{PY_CHARS}]+)\s*/")
TONE_CHARS = re.compile(f"[{TONE}]")
NR_TOKEN = re.compile(r"Nr\.\s?(\d+)")
BROKEN_NR = re.compile(r"Nr(?!\.\s?\d)|[Vv]gl\.\s*\d")
PARA = re.compile(r"<p(?:\s[^>]*)?>(.*?)</p>", re.DOTALL)
TAG = re.compile(r"<[^>]+>")
ENTRY_BREAK = re.compile(
    r"<br\s*/?>\s*<br\s*/?>(?=(?:\s|&nbsp;)*Nr\.\s?\d+\s*[^\d\s(])", re.IGNORECASE
)
ENTRY_START = re.compile(r"Nr\.\s?\d+")
ENTRY_NR = re.compile(r"Nr\.\s?(\d+)\s*")


def clean(fragment: str) -> str:
    """HTML fragment -> plain text, tags stripped, entities decoded, ws normalized."""
    s = re.sub(r"<br\s*/?>", " ", fragment, flags=re.IGNORECASE)
    s = TAG.sub("", s)
    s = htmllib.unescape(s)
    s = s.replace("\xa0", " ")
    return re.sub(r"\s+", " ", s).strip()


def parse_traditional(text: str, head: str) -> str | None:
    """`trad. …` -> the single traditional glyph.

    A character's traditional form is one glyph, so we take the first CJK glyph
    that *immediately* follows `trad.` (optionally `trad. auch`, or a quoted part
    it is written with: `trad. auch mit „Metall“ 鑵`). A glyph before a colon is
    that part, not the form (`trad. mit „Fuß“ 止: 歷`). When other prose
    intervenes ("trad. nur im Wort 老板", "trad. mit 山") there is no clean
    traditional form, so we return None rather than grab a glyph from the prose.
    A `trad.` in the brackets of another glyph is that one's: in 合, „Vgl. auch Nr.29
    会 (trad. 會)“ says nothing of 合. Brackets right after the headword `head` are its own,
    whatever else they hold (盐 (jap. 塩, trad. 鹽)). One that says where a part comes from is
    another's as well: 田's „/léi/ (aus trad. 畾, „Donner“)“ is the 畾 of 雷.
    """
    for m in re.finditer(
        f"trad\\.\\s*(?:auch\\s*)?(?:mit\\s*„[^“”]*[“”]\\s*)?([{CJK}])(?!\\s*:)", text
    ):
        bracket = re.search(f"([{CJK}]?)\\s*\\(([^()]*)$", text[: m.start()])
        if (
            bracket
            and bracket.group(1) != head
            and re.search(f"[{CJK}]", "".join(bracket.groups()))
        ):
            continue
        if bracket and re.search(r"\baus\s*$", bracket.group(2)):
            continue
        return m.group(1)
    return None


def parse_long_forms(text: str, head: str) -> list[str]:
    """Every glyph a bracket of the headword's gives after `trad.`, the traditional one
    among them: 坛 (trad. 壇 壜) „Altar“ (trad. 罈 罎) „Krug“, or 发 (trad. 發) … /fà/ (trad.
    髮). Two characters merged into one short form have a long form each. Only the brackets
    of the headword count: the last glyph before one, other brackets left out, is the
    headword (not 里 in „Vgl. Nr.50 里 /lǐ/ „innen“ (trad. 裏)“), and no `Nr.` stands in
    it. The traditional glyph comes first, however it was found."""
    trad = parse_traditional(text, head)
    out = [trad] if trad else []
    run = f"[{CJK}](?:\\s*(?:→|,|oder|und|bzw\\.)?\\s*[{CJK}])*"
    for m in re.finditer(f"trad\\.\\s*(?:auch\\s*)?({run})", text):
        bracket = re.search(r"\(([^()]*)$", text[: m.start()])
        if (
            not bracket
            or "Nr." in bracket.group(1)
            or re.search(r"\baus\s*$", bracket.group(1))
        ):
            continue
        before = text[: bracket.start()]
        while re.search(r"\([^()]*\)", before):
            before = re.sub(r"\([^()]*\)", "", before)
        if re.findall(f"[{CJK}]", before)[-1:] != [head]:
            continue
        out += [
            g for g in re.findall(f"[{CJK}]", m.group(1)) if g != head and g not in out
        ]
    return out


GLOSS = re.compile(r"„([^“”]*)[“”]")
CARON = str.maketrans("ăĕĭŏŭӗ", "ǎěǐǒǔě")
MARKS = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù"}
MISPLACED = {
    v + MARKS[w][t]: MARKS[v][t] + w
    for v, w in ("ai", "ei", "ao", "ou")
    for t in range(4)
}


def pinyin(syllable: str) -> str:
    """A reading as written -> standard tone marks (`text` keeps it as written)."""
    s = syllable.translate(CARON)
    for wrong, right in MISPLACED.items():
        s = s.replace(wrong, right)
    return s


ABBREV = re.compile(
    r"\b(?:klass|gramm|schriftsprachl|umgangssprachl|mündl|urspr|trad|vgl|sog|bzw|phon|sem|jap|chin|ca|u\.a|z\.B|v\.a|o\.ä)\.$",
    re.IGNORECASE,
)


def sentence_end(span: str) -> int | None:
    """Offset of the first `;` or sentence-final `.` (abbreviations don't count)."""
    for m in re.finditer(r"[;.](?=\s|$)", span):
        if m.group() == "." and ABBREV.search(span[: m.end()]):
            continue
        return m.start()
    return None


LINK = re.compile(
    r"(?:(?:oder|und|bzw\.|auch|heute|oft|selten|als|sowie|vor allem|aber)\s*)+",
    re.IGNORECASE,
)


def bare_gloss(span: str, cut_short: bool) -> str | None:
    """Unquoted gloss right after a reading: "/men/ Pluralsuffix für … ."

    Ends at the first sentence end. If instead the span ran into the next
    reading or the etymology's first glyph (`cut_short`), its tail is a dangling
    lead-in ("…, heute vor allem in 什么"), so fall back to the part before the
    last comma, or nothing.
    """
    stop = sentence_end(span)
    if stop is not None:
        s = span[:stop]
    elif cut_short:
        s = span.rpartition(",")[0]
    else:
        s = span
    s = re.sub(r"\s+", " ", s).strip(" ,;:/„“”")
    s = re.sub(r"\s+,", ",", s)
    return s if s and s[0].isalpha() and len(s) <= LONGEST_GLOSS else None


QUALIFIER = re.compile(r"\s*,\s*((?:[^\W\d][\w.]*\s+){1,4})")
ETYMOLOGY = re.compile(r"Signifik|Phonetik|Komponent|symbolis|wozu|daher|^\W*als\s*$")
ORIGINALLY = re.compile(r"\s*\.\s*(Ursprünglich(?:\s+wohl)?)\s*")
BARE = re.compile(r"\s*,\s*([^\W\d][\w.-]*(?:\s+[\w.-]+){0,2})\s*[;,]\s*")
MEASURE = re.compile(
    r"\s*,?\s*\(([^()]*\bZEW\b[^()]*)\)|\s*(?:,|und|sowie)\s+((?:[^\W\d]\w*\s+){0,2}ZEW\b(?:\s+für\s+[^.;,:()„“”]+)?)\s*(?=[.;,:]|$)"
)


def quoted_run(head: str, masked: str, gm: re.Match, end: int) -> list[str]:
    """The quoted sense groups from `gm` on: `„beenden“, „begreifen“`.

    One reading may carry several. Only a comma, „und“ or „sowie“ may stand between them
    (命's „Leben, Schicksal” und „Befehl”), or a slash
    (后's „hinter, nach, später“ / „Königin“), or after a comma a few words that
    qualify the next (就's „sich nähern“, heute gramm. Partikel „entsprechend, …“),
    which stay with it, or a few unquoted words of a sense group of their own (里's
    Längenmaß) — a sentence end or any other prose means the next quote belongs to
    the etymology. What Guder says the sense is a measure word for right after the
    run joins its last group (些's „einige; ZEW für kleine, unbestimmte Mengen“).
    """
    parts, stop = [], gm.end()
    m: re.Match | None = gm
    while m:
        gap = masked[stop : m.start()]
        gloss = re.sub(r"\s+", " ", head[m.start(1) : m.end(1)]).strip()
        if not parts or re.fullmatch(r"[\s,;]*|\s*(?:und|sowie)\s*", gap):
            parts.append(gloss)
        elif re.fullmatch(r"\s*/\s*", gap):
            parts[-1] += f" / {gloss}"
        elif (
            (q := QUALIFIER.fullmatch(gap))
            and sentence_end(gap) is None
            and not ETYMOLOGY.search(gap)
        ):
            parts[-1] += f"; {q.group(1).strip()}: {gloss}"
        elif (b := BARE.fullmatch(gap)) and not ETYMOLOGY.search(gap):
            parts += [b.group(1), gloss]
        elif (o := ORIGINALLY.fullmatch(gap)) and not CJK_CHAR.search(gloss):
            parts[-1] += f"; {o.group(1).lower()}: {gloss}"
            stop = m.end()
            break
        else:
            break
        stop = m.end()
        m = GLOSS.search(masked, stop, end)
    if parts and (z := MEASURE.match(head, stop, end)):
        parts[-1] += f"; {re.sub(r'\s+', ' ', z.group(1) or z.group(2)).strip()}"
    return [p for p in parts if p]


def parse_readings(rest: str) -> list[dict]:
    """Headword pinyin readings (+ gloss) from the leading meaning block.

    Only the run of `/pinyin/ „gloss“` units at the very start counts as the
    headword's readings. Once a CJK glyph appears before a `/pinyin/` token we
    have entered the etymology (which cites component glyphs and their readings),
    so we stop — this keeps component readings out of the headword field.
    """
    head = rest

    def blank(m):
        return " " * len(m.group(0))

    masked = head
    while True:
        new = re.sub(r"\([^()]*\)", blank, masked)
        if new == masked:
            break
        masked = new
    masked = GLOSS.sub(lambda g: "„" + " " * len(g.group(1)) + "“", masked)
    masked = re.sub(f"^\\s*[{CJK}]+", blank, masked)

    matches = list(PINYIN.finditer(masked))
    kept, prev_end = [], 0
    for m in matches:
        gap = masked[prev_end : m.start()]
        if CJK_CHAR.search(gap):
            break
        if (
            kept
            and sentence_end(gap) is not None
            and re.search(r"“\s*$|Phonetik|Signifik|Komponente|homograph", gap)
        ):
            break
        if (
            kept
            and not TONE_CHARS.search(m.group(1))
            and re.search(r"Lehnw|Transkription|Silbe", gap)
        ):
            break
        kept.append(m)
        prev_end = m.end()

    if not kept:
        bare = re.match(rf"\s*([{PY_CHARS}]+)\b", masked)
        if bare and TONE_CHARS.search(bare.group(1)):
            gm = GLOSS.search(head, bare.end(), bare.end() + 120)
            return [
                {
                    "pinyin": pinyin(bare.group(1)),
                    "gloss": gm.group(1).strip() if gm else None,
                }
            ]
        return []

    etym = CJK_CHAR.search(masked, prev_end)
    region_end = etym.start() if etym else len(head)

    glosses = []
    for i, m in enumerate(kept):
        last = i + 1 == len(kept)
        end = region_end if last else min(kept[i + 1].start(), region_end)
        gm = GLOSS.search(masked, m.end(), end)
        if gm and sentence_end(masked[m.end() : gm.start()]) is None:
            lead = re.fullmatch(
                r"\s*([^\W\d][^„“”]*?)\s*,\s*", masked[m.end() : gm.start()]
            )
            if lead and CJK_CHAR.search(lead.group(1)):
                lead = None
            gloss = ", ".join(
                [
                    *([re.sub(r"\s+", " ", lead.group(1))] if lead else []),
                    *quoted_run(head, masked, gm, end),
                ]
            )
        else:
            span = masked[m.end() : end]
            cut_short = end == region_end and etym is not None
            gloss = bare_gloss(span, cut_short=cut_short)
            if gloss and not last:
                head_, _, tail = gloss.rpartition(",")
                if head_ and LINK.fullmatch(tail.strip()):
                    gloss = head_.strip()
                if LINK.fullmatch(gloss):
                    gloss = None
            stop = sentence_end(span)
            if gloss and stop is not None and span[stop] == ";":
                gm = GLOSS.search(masked, m.end() + stop + 1, end)
                if gm and re.fullmatch(r"\s*", masked[m.end() + stop + 1 : gm.start()]):
                    gloss = ", ".join([gloss, *quoted_run(head, masked, gm, end)])
        glosses.append(gloss or None)
    for i in range(len(kept) - 2, -1, -1):
        if (
            glosses[i] is None
            and not masked[kept[i].end() : kept[i + 1].start()].strip()
        ):
            glosses[i] = glosses[i + 1]
    i = 0
    while i < len(kept):
        j = i + 1
        while (
            j < len(kept)
            and glosses[j] == glosses[i]
            and not masked[kept[j - 1].end() : kept[j].start()].strip()
        ):
            j += 1
        main, sep, after = (glosses[i] or "").partition("; ")
        senses = main.split(" / ")
        if j - i > 1 and len(senses) == j - i:
            glosses[i:j] = [s + sep + after for s in senses]
        i = j

    readings, seen = [], set()
    for m, gloss in zip(kept, glosses, strict=True):
        py = pinyin(m.group(1))
        if py not in seen:
            seen.add(py)
            readings.append({"pinyin": py, "gloss": gloss})
    return readings


def parse_entry(raw_frag: str, edits: dict[int, dict]) -> dict | None:
    text = clean(raw_frag)
    m = ENTRY_NR.match(text)
    if not m:
        return None
    rank = int(m.group(1))
    rest = text[m.end() :]
    edit = edits.get(rank) or {}
    for wrong, right in edit.get("patch") or []:
        if rest.count(wrong) != 1:
            raise SystemExit(
                f"Nr.{rank}: the patch {wrong!r} no longer matches once — recheck the source"
            )
        rest = rest.replace(wrong, right)
    if broken := BROKEN_NR.search(rest):
        near = rest[max(0, broken.start() - 20) : broken.end() + 20]
        raise SystemExit(
            f"Nr.{rank}: a reference that is not `Nr.<number>` in {near!r} — set it right in its `patch`"
        )
    head = CJK_CHAR.search(rest)
    if not head:
        return None
    char = head.group(0)
    if edit.get("char", char) != char:
        raise SystemExit(f"entries.json: Nr.{rank} is {char}, not {edit['char']}")

    traditional = parse_traditional(rest, char)
    readings = parse_readings(rest)
    for py, gloss in edit.get("readings") or []:
        if f"/{py}/ „{gloss}“" not in rest:
            raise SystemExit(
                f"Nr.{rank}: no reading /{py}/ „{gloss}“ in the prose — recheck the source"
            )
        readings.append({"pinyin": py, "gloss": gloss})
    for py, gloss in (edit.get("glosses") or {}).items():
        if py not in [r["pinyin"] for r in readings]:
            raise SystemExit(
                f"Nr.{rank}: no reading {py} for the gloss {gloss!r} — recheck the source"
            )
        next(r for r in readings if r["pinyin"] == py)["gloss"] = gloss
    refs = sorted({int(n) for n in NR_TOKEN.findall(rest)} - {rank})
    return {
        "rank": rank,
        "char": char,
        "traditional": traditional,
        "readings": readings,
        "pinyin": [r["pinyin"] for r in readings],
        "refs": refs,
        "text": rest.strip(),
    }


def parse_source(raw: str, edits: dict[int, dict] | None = None) -> list[dict]:
    """Guder's page -> entries in rank order, their parts still to come. `edits` is
    `entries.json` by rank (`entries.load`)."""
    entries = []
    for frag in fragments(raw):
        e = parse_entry(frag, edits or {})
        if e:
            entries.append(e)
    return sorted(entries, key=lambda e: e["rank"])


def fragments(raw: str) -> list[str]:
    """The HTML of each entry of the page, in the order of the page."""
    return [
        frag
        for para in PARA.findall(raw)
        for frag in ENTRY_BREAK.split(para)
        if ENTRY_START.match(clean(frag))
    ]


def printed(raw: str) -> dict[int, str]:
    """The prose of each entry as Guder printed it, by rank: what a `patch` matches in."""
    out = {}
    for frag in fragments(raw):
        text = clean(frag)
        m = ENTRY_NR.match(text)
        if m:
            out[int(m.group(1))] = text[m.end() :]
    return out
