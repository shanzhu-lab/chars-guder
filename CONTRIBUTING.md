# Contributing

A contribution comes in under the license of the files it changes, as [`REUSE.toml`](REUSE.toml) states it.
There is nothing to sign.

## Data

The data is Andreas Guder's text, under CC BY-SA 4.0.
A correction of `entries.json`, or a translation of his text, comes in under the same license.
[`docs/BUILD.md`](docs/BUILD.md) describes `entries.json`, and says where each kind of fix goes.
`source/` holds his posts, cut from the saved pages, and their text is never edited.
A slip in his prose is set right by the `patch` of its entry.

The easiest way to correct an entry is the site at [shanzhu.de/chars-guder](https://shanzhu.de/chars-guder/).
Choose a character, change what is wrong, and send the correction with a GitHub account or by email.
With an account, GitHub opens a pull request that adds one file to `corrections/`.
A check answers on the pull request with a picture of the entry before and after, and says whether the dataset builds with it.
Once the pull request is merged, the correction is folded into `entries.json` and its file is deleted.
A correction sent by email is the same file, which a maintainer adds to `corrections/`.

## Code

The code is under MIT OR Apache-2.0, at your option.
Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in the work by you, as defined in the Apache-2.0 license, shall be dual licensed as above, without any additional terms or conditions.

## Checks

Run the hooks before you open a pull request:

```sh
nix develop -c prek run --all-files
nix flake check
```
