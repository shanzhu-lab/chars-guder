# chars-guder

[![CI](https://github.com/shanzhu-lab/chars-guder/actions/workflows/ci.yml/badge.svg)](https://github.com/shanzhu-lab/chars-guder/actions/workflows/ci.yml)

`chars-guder` builds Andreas Guder's [_2000+ Schriftzeichen-Etymographien_](https://blogs.fu-berlin.de/andreasguder-hanzi/2000-schriftzeichen-etymographien/), his German explanations of the 2,420 most frequent Chinese characters, into structured data. It keeps his prose and adds what is read from it, and what a review decides where he leaves it open: the readings and their glosses, the components with their roles, where each sits in the glyph and which strokes draw it. The data is the work of Andreas Guder 顾安达 and is under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Contents

`nix build` writes `result/`:

| File              | Holds                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `characters.json` | one entry per character, with Guder's prose, what is read from it and what the review adds |
| `signifika.json`  | his list of the 60 most important Signifika                                                |
| `schema/`         | the JSON Schema of each JSON file                                                          |
| `NOTICE.md`       | the source, author and license of each file                                                |
| `LICENSES/`       | the text of each license                                                                   |

The components were read from his prose by a language model and reviewed by hand, and some roles are the review's and not his, so `text`, his prose, stays the authority. The data was made for [Guzi](https://github.com/shanzhu-lab/guzi), a Hanzi Explorer, and a few fields say how Guzi shows an entry.

[`docs/SCHEMA.md`](docs/SCHEMA.md) describes the format.

An error in the data is corrected at [shanzhu.de/chars-guder](https://shanzhu.de/chars-guder/), in German or English and without knowing the format. [`CONTRIBUTING.md`](CONTRIBUTING.md) says what happens to a correction.

## Usage

Download the archive of a [release](https://github.com/shanzhu-lab/chars-guder/releases). Releases follow Semantic Versioning, and the major version is the schema version of the build.

With Nix, build it, or take the flake as an input and use its `packages.<system>.default`:

```sh
nix build github:shanzhu-lab/chars-guder
```

From Rust, read it through the crate, pinned to a commit:

```toml
chars-guder = { git = "https://github.com/shanzhu-lab/chars-guder", rev = "<commit>" }
```

## Development

```sh
nix develop            # the dev shell, or `direnv allow` once
nix build              # result/
nix flake check        # the build, the tests and the formatting
nix fmt                # format every file
prek install           # run the hooks before every commit
prek run --all-files   # run them by hand
python builder/build.py --out out   # the data without Nix, which checks entries.json
python -m tools.diff                # what is new or changed on Guder's blog
python -m tools.fetch               # save his posts from the blog to source/
python -m tools.site                # the data of the correction site, to site/static/data
npm --prefix site run dev           # the correction site
```

[`docs/BUILD.md`](docs/BUILD.md) says how the build works.

## Sources

| Source                                                                                                                                                        | Author                                       | License                                                         | Pinned by                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------- | ------------------------------------- |
| [2000+ Schriftzeichen-Etymographien](https://blogs.fu-berlin.de/andreasguder-hanzi/2000-schriftzeichen-etymographien/)                                        | Andreas Guder 顾安达                         | [CC-BY-SA-4.0](https://creativecommons.org/licenses/by-sa/4.0/) | `source/`, saved 2026-10-17           |
| [Die 60 wichtigsten Signifika der chinesischen Schrift](https://blogs.fu-berlin.de/andreasguder-hanzi/die-60-wichtigsten-signifika-der-chinesischen-schrift/) | Andreas Guder 顾安达                         | [CC-BY-SA-4.0](https://creativecommons.org/licenses/by-sa/4.0/) | `source/`, saved 2026-09-18           |
| [chars-makemeahanzi](https://github.com/shanzhu-lab/chars-makemeahanzi)                                                                                       | Arphic Technology, by way of Shaunak Kishore | [Arphic-1999](https://spdx.org/licenses/Arphic-1999.html)       | `flake.lock`, as `chars-makemeahanzi` |

CC BY-SA 4.0 asks an adaptation to credit Guder, link the license, say what was changed and stay under the same license, which `meta.notice` of both files and `NOTICE.md` do. Of chars-makemeahanzi the build reads how many strokes each glyph has and nothing else, to check the stroke indices of `entries.json`, so nothing under its license is in `result/`. The correction site draws the glyphs from its outlines, and serves its notice and licenses beside them.

## License

The data in `result/` is the work of Andreas Guder 顾安达 and is under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `result/NOTICE.md` names the license of each file. The saved sources, and the files made from them by hand, are under the same license. Only the code is under [MIT](types/LICENSE-MIT) or [Apache-2.0](types/LICENSE-APACHE), at your option. [`REUSE.toml`](REUSE.toml) states the license of every file.
