# The format of `characters.json` and `signifika.json`

The fields are documented in the types crate, [`types/src/lib.rs`](../types/src/lib.rs), and in `result/schema/`, which the build makes from it.
This file says what spans fields, and why.
[`BUILD.md`](BUILD.md) describes `entries.json`, the file kept by hand that feeds the build.

## The envelope

```json
{
  "meta": {
    "schema": 1,
    "source": "https://blogs.fu-berlin.de/andreasguder-hanzi/2000-schriftzeichen-etymographien/",
    "fetched": "2026-10-17",
    "author": "Andreas Guder 顾安达",
    "license": "CC-BY-SA-4.0",
    "notice": "…",
    "count": 2420,
    "corpus": "…",
    "ids": { "source": "…", "date": "…", "unicode": "…", "author": "…" }
  },
  "characters": []
}
```

`meta` comes first in both files.
`schema` is the schema version, and the major version of the releases that hold it.
A reader rejects a file of another version before it reads any other field, as `chars_guder::read_characters` and `chars_guder::read_signifika` do.
`fetched` is the day Guder's page was saved.
The day of the build is in no field, so two builds of one commit are the same files.
`notice` credits Guder and names every change, as CC BY-SA 4.0 asks, so a file still says it once it leaves `result/`.

Only `characters.json` has `corpus`, the corpus behind the frequency ranks, and `ids`, the source of the places of the components.
It is written without spaces or line breaks, as it holds 2.3 MB.

## `characters.json`

`characters` is a list in the order of the ranks and not a map keyed by character, as `rank` is the Nr. by which Guder's prose and `refs` cite an entry.

```json
{
  "rank": 8,
  "char": "有",
  "traditional": null,
  "readings": [{ "pinyin": "yǒu", "gloss": "haben, besitzen" }],
  "pinyin": ["yǒu"],
  "components": [
    {
      "char": null,
      "roles": ["signifikum", "phonetikum"],
      "certain": true,
      "form": "heute",
      "meaning": "Hand",
      "reading": "yòu",
      "glyph": "又"
    },
    {
      "char": "月",
      "roles": ["signifikum"],
      "certain": true,
      "form": "heute",
      "full": "肉",
      "meaning": "Fleisch",
      "reading": "ròu"
    }
  ],
  "ids": {
    "slots": [["⿸0"], ["⿸1"]],
    "longSlots": null,
    "longGlyphs": null,
    "from": [null, "肉"]
  },
  "strokes": [[0, 1], [2, 3, 4, 5]],
  "strokesLong": null,
  "kind": { "type": "會意", "also": "形聲" },
  "refs": [],
  "text": "有 /yǒu/ „haben, besitzen“. Links oben Komponente „Hand“ /yòu/ in sem. und phon. Funktion …"
}
```

### Prose

`text` is Guder's prose and the authority for every other field.
Typos, spacing and wrong cross-references are corrected.
Old spelling stays, and so does a glyph he got wrong, as each component has to stand in the prose.

- **`readings`** are cut from the prose by a parser, so a gloss can be partial.
  Further senses follow a semicolon.
  A gloss is null where Guder gives none (柏 /bó/), and 脏 has no reading, as its entry opens with prose.
- **Tone marks** are normalized in `readings` and `pinyin`.
  `text` keeps a mark on the wrong vowel, so 斋 has the reading `zhāi` and the prose `/zhaī/`.
- **`refs`** can name a rank above 2420, as Guder also cites rarer characters.
  Such a reference has no entry.

### Components

`components` and `subcomponents`, the parts of a component, were read from the prose by a language model and checked by hand.
A review then added what the prose leaves open:

- a role where Guder names a part without one. It never changes a role he gives.
- `glyph`, where it can identify a part he names by its meaning alone, whose `char` is null.
- a part he does not list, marked `extra`.
- a part only the glyph shows, which has `ids` of its own.

The dataset does not mark which roles are the review's.
`entries.json` does, with `review`.

`form` says which form of the character has the part.
It is `heute` for the glyph as printed today, `traditionell` for the traditional glyph alone, and `historisch` or `japanisch` for a form that is neither.

`fold` and `late` only say how [Guzi](https://github.com/shanzhu-lab/guzi) arranges the parts on its page.

### Places and strokes

The lists in `ids`, `strokes` and `strokesLong` run parallel to `components`.
时, traditionally 時, shows how they differ:

| `components`     | 日          | 寺              | 寸        |
| ---------------- | ----------- | --------------- | --------- |
| `form`           | `heute`     | `traditionell`  | `heute`   |
| `ids.slots`      | `["⿰0"]`   | `["⿰1"]`       | `["⿰1"]` |
| `ids.longSlots`  | `["⿰0"]`   | `["⿰1"]`       | `null`    |
| `ids.longGlyphs` | 日          | 寺              | `null`    |
| `strokes`        | `[0,1,2,3]` | `null`          | `[4,5,6]` |
| `strokesLong`    | `[0,1,2,3]` | `[4,5,6,7,8,9]` | `null`    |

`slots` places a component in the glyph of its own `form`, and `longSlots` in the traditional glyph.
寸 has no place in 時, although 寺 contains one, because today's 寸 replaced the whole 寺.
`historisch` and `japanisch` components have no slots.

A slot is a path through the glyph's Ideographic Description Sequence, from the outside in.
Each step is an operator and the index of the part below it, so `⿱0⿰1` is the right half of the top half, and `""` is the whole glyph.
A component has several slots where it occurs more than once (品's 口) or surrounds another (赢's 𣎆).

Strokes are indices into the glyph's strokes in [chars-makemeahanzi](https://github.com/shanzhu-lab/chars-makemeahanzi), counted from 0.
Two components can share a stroke.
A component of another form has strokes in today's glyph only where that still shows it, as 生 does its `historisch` 屮.
`strokesLong` is null as a whole where chars-makemeahanzi lacks the traditional glyph.

Four more lists in `ids` are left out where an entry has nothing to say in them:

| List     | Holds                                                               | Example                  |
| -------- | ------------------------------------------------------------------- | ------------------------ |
| `longIn` | another traditional glyph that has the component                    | 发 (發): 髟 stands in 髮 |
| `histIn` | the older glyph that has it                                         | 个: 竹 stands in 箇      |
| `glyphs` | the shape in which a component without a `char` stands in the glyph | 伏: 人 stands as 亻      |
| `from`   | the glyph a component goes back to                                  | 有: 月 goes back to 肉   |

`strokesIn` has the strokes in the glyphs of `longIn` and `histIn`, keyed by glyph.

### Types and loans

`kind.type` is one of the four of the 六書 that say how a glyph is made: 象形 (pictogram), 指事 (simple ideogram), 會意 (compound ideogram) or 形聲 (phonogram).
It follows from the Phonetikum Guder names, or else is the review's.
An entry without a clear type has no `kind`.

- `also` is a second type. 有 is 會意 and also 形聲, as its hand holds the meat and gives the sound.
- `long` says that the type is the traditional glyph's, as for 个 (個).
- `short` is then the type of today's glyph, where it has one of its own: 國 is 形聲, 国 is 會意.

`picture` says what a pictogram shows.
假借, the borrowing of a glyph for another word, says how a glyph is used and not how it is made, so it has a field of its own, `loan`.
轉注, the last of the six, is left out.

## `signifika.json`

`signifika` has one entry per row of Guder's table of the 60 most important Signifika.
It has 61, as 阝 is two of them, on the left 阜 and on the right 邑.
A Signifikum has one or more `forms`, such as 氵 and 水.
`named` are the full characters he gives in brackets, and `aliases` the older forms his prose uses, such as 艸 for 艹.
