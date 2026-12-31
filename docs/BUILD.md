# How the build works

```
source/etymographien.html ─┐
source/signifika.html ─────┤
entries.json ──────────────┼─ builder/build.py ─→ result/
chars-makemeahanzi ────────┘
```

`builder/build.py` writes the data, in Python with the standard library alone.
The types of the dataset are written once, in the Rust crate `chars-guder` in `types/`.
The binary `chars-guder-builder` in `builder/` writes `schema/` from them and checks the data against them.

## The sources

- **`source/`** holds Guder's two posts, each the unedited element `<div class="entry-content">` of its page.
  The rest of the page belongs to the blog, and his license does not cover it.
  `FETCHED` in `builder/guder/parse.py` and `builder/guder/signifika.py` is the day each was saved.
- **`entries.json`** holds everything added to them, and is the one file kept by hand.
- **[chars-makemeahanzi](https://github.com/shanzhu-lab/chars-makemeahanzi)** is a flake input, pinned by `flake.lock`.
  The build reads only how many strokes each glyph has, to check those in `entries.json`.

## The build

1. `guder/parse.py` cuts the page into entries, applies the patches, and parses rank, headword, traditional glyph, readings and cross-references.
2. `guder/parts.py` checks the parts in `entries.json` and adds them.
   Every glyph, reading and quote has to stand in the prose, and every stroke has to exist in the glyph.
3. `guder/signifika.py` reads his table of Signifika.
4. `build.py` writes both files, `NOTICE.md` from the same values as their `meta`, and the license texts from `spdx-license-list-data` of nixpkgs.

The build stops at anything that does not fit, such as a patch without a match or a cross-reference that is not `Nr.<number>`.

`nix flake check` builds the dataset, runs the tests, checks the formatting, and reads `result/` back through the crate with `chars-guder-builder check`.
That fails on any field the types do not know or would write differently.
CI also rebuilds the dataset with `nix build --rebuild`, which fails when a second build differs from the first.

## `entries.json`

It has one block per entry, keyed by Nr., and one line per part:

```json
"8": {"char": "有",
  "kind": "會意+形聲",
  "parts": [
    {"char": null, "glyph": "又", "role": "SP", "meaning": "Hand", "reading": "yòu", "at": "⿸0", "strokes": "0-1", "evidence": "Links oben Komponente „Hand“ /yòu/ in sem. und phon. Funktion"},
    {"char": "月", "role": "S", "review": true, "full": "肉", "from": "肉", "meaning": "Fleisch", "reading": "ròu", "at": "⿸1", "strokes": "2-5", "evidence": "In der Hand 肉 /ròu/ „Fleisch“ (in der „Mond-artigen“ Kurzform 月)"}]},
```

Only `char` and `parts` are always there.

| Key        | Holds                                                                                   |
| ---------- | --------------------------------------------------------------------------------------- |
| `char`     | the headword, which checks the Nr.                                                      |
| `patch`    | corrections of the prose, as pairs of `[as printed, as meant]` that each match once     |
| `glosses`  | the gloss of a reading, by its pinyin, where the parser cannot cut it from the prose    |
| `readings` | a reading he gives only later in the prose, as `[pinyin, gloss]`                        |
| `kind`     | the type of the glyph, or `{"long": …, "short": …}` where it is the traditional glyph's |
| `loan`     | the word a borrowed glyph (假借) first wrote                                            |
| `picture`  | what a pictogram (象形) shows                                                           |
| `parts`    | its parts                                                                               |

What Guder says of a part:

| Key                                               | Holds                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `char`                                            | its glyph, `null` where he gives only its meaning                                     |
| `role`                                            | `S` Signifikum, `P` Phonetikum, `SP` or `PS` both, `K` neither, with `?` if he hedges |
| `form`                                            | `traditionell`, `historisch` or `japanisch`, left out for a part of today's glyph     |
| `full`, `long`, `older`, `variant`, `alternative` | its other shapes                                                                      |
| `meaning`, `reading`                              | its meaning and pinyin                                                                |
| `parent`                                          | the part it is a part of                                                              |
| `evidence`                                        | the words of the prose that say so, verbatim                                          |

What is added to it:

| Key            | Holds                                                                                                 |
| -------------- | ----------------------------------------------------------------------------------------------------- |
| `review`       | `true` where the role is the review's                                                                 |
| `extra`        | `true` for a part he does not list                                                                    |
| `visible`      | `true` for a part only the glyph shows                                                                |
| `glyph`, `as`  | for a part without a `char`, the glyph it is and the shape it has here                                |
| `from`         | the glyph it goes back to, where that is not its `older`                                              |
| `at`           | its place in the glyph of its `form`, as paths like `⿱0 ⿱1⿲0`                                      |
| `strokes`      | its strokes in today's glyph, as ranges like `0-9 14-16`                                              |
| `trad`         | the same in the traditional glyph, as `{"as", "at", "strokes"}`, with `as` and `at` where they differ |
| `in`           | another form of the character that has it, with its strokes there, as `{"髮": "0-9"}`                 |
| `note`         | a remark                                                                                              |
| `fold`, `late` | how [Guzi](https://github.com/shanzhu-lab/guzi) arranges it                                           |

[`SCHEMA.md`](SCHEMA.md) explains places, strokes and types.

When an entry is corrected:

- A patch that changes quoted words changes the `evidence` as well.
- A patch follows the form Guder uses most, such as `辵 → 辶`, `彳 + 止` and `Nr.166`.
  Old spelling is not a mistake and stays.
- A part whose role turns out to be Guder's own loses its `review`.
- An entry whose component turns out to be Guder's Phonetikum gets the `kind` 形聲, alone or beside the review's.
  A Phonetikum inside a component does not count.

## Corrections

`site/` is the correction site, a Svelte app served at `shanzhu.de/chars-guder`, with each entry at `/<Nr>`.
It shows an entry as a reader sees it and edits its whole block of `entries.json`:
the parts with their roles, forms, places and strokes, the evidence, the patches of the prose, the readings and the type.
Where a reader changes the glyph or the evidence of a part, the site sets `visible` and `extra` itself:
`visible` where the glyph is not in the prose, and `extra` where it is but the part has no evidence.
`site/src/lib/check.ts` holds the checks of the build that concern one entry, so that a reader is told what does not fit before sending.
A test runs them over every entry, and compares the site's digest and layout of each block with the builder's.

`python -m tools.site` writes the site's data to `site/static/data`:
one file per entry with its prose as printed, its block and the block's digest,
one file per glyph with the outlines of its strokes from chars-makemeahanzi,
and the list of the entries.

The site sends a correction as one file, `corrections/<Nr>-<id>.json`:

```json
{
  "correction": 1,
  "entry": 8,
  "base": "…",
  "block": {}
}
```

`block` is the entry's whole block as it is to be.
`base` is the digest of the block it was made from, and a correction of an entry that has changed since is refused.
With a GitHub account, the site opens GitHub's editor with the file filled in, which forks the repository and opens a pull request.
Without one, it writes an email with the file, which a maintainer adds to `corrections/`.

Three workflows carry a correction:

- `correction.yml` runs on a pull request that touches `corrections/`.
  It runs the code of the main branch over the files of the pull request and nothing else of it.
  It takes a picture of each entry before and after with `nix run .#preview`, folds the corrections in and builds the dataset,
  pushes the pictures to the branch `previews` and shows them in a comment on the pull request.
- `fold.yml` runs when a file of `corrections/` reaches the main branch.
  It runs `python -m tools.correct`, which folds every correction into `entries.json` and deletes its file, builds the dataset, and commits.
- `ci.yml` builds the site with `nix build .#site` and deploys it to GitHub Pages from the main branch.

## Places and strokes

The places and strokes of the parts are kept by hand, and nothing recomputes them.
Both started from data that is taken as fact and that the build does not read:

- The places come from [BabelStone's IDS](https://www.babelstone.co.uk/CJK/IDS.TXT) by Andrew West.
  Its header says that IDS are facts, free to use without permission or attribution.
- Which stroke belongs to which part comes from `dictionary.txt` of [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) by Shaunak Kishore, under LGPL 3.
  It is a fact about the glyph, as an IDS is.

## The tools

They run from the root of the repository, in the dev shell:

```sh
python builder/build.py --out out        # build the data without Nix, which checks entries.json
python -m tools.diff                     # what is new or changed on Guder's blog
python -m tools.fetch                    # save his posts from the blog to source/
python -m tools.entry 8                  # an entry's prose and parts
python -m tools.entry --unplaced         # entries with a part that has no place or no strokes
python -m tools.entry --since OLD.html   # entries new or changed since an older save that every patch fits
python -m tools.check 8                  # what to decide by eye, which never fails
python -m tools.patches                  # every correction of the prose
python -m tools.format                   # put entries.json back in its layout
python -m tools.site                     # the data of the correction site, to site/static/data
python -m tools.correct                  # fold the corrections of corrections/ into entries.json
```

## When Guder's page changes

1. Run `python -m tools.diff` and keep its output, the list of entries to read again.
2. Run `python -m tools.fetch`.
   It writes only the posts that changed, and nothing where a page cannot be read or its layout has changed.
3. Run `python builder/build.py --out out` and correct each patch it stops at.
4. Give each new entry a block with its `char` and empty `parts`.
5. Read the new and changed entries with `python -m tools.entry <Nr.>`, and bring their parts up to date.
6. Run `nix build` and `nix flake check`.

A newer chars-makemeahanzi is taken with `nix flake update chars-makemeahanzi`.

## Releases

A release is a tag `v<major>.<minor>.<patch>` on `main`.
The release workflow builds `result/` and attaches it as `chars-guder-<tag>.tar.gz` with its SHA-256.
New entries make a minor release, and corrections a patch.
A new format makes a major one, and raises `SCHEMA` in `types/src/lib.rs`, `builder/build.py` and `builder/guder/signifika.py`.
