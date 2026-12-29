"""Rewrite `entries.json` as the build expects to find it: the entries in rank order, one
key to a line and one part to a line.

    python -m tools.format [--check]

With `--check` it changes nothing and fails where the file is not written so.
"""

import sys

from guder import entries

from . import ENTRIES


def main() -> int:
    text = entries.dump(entries.load(ENTRIES))
    if text == ENTRIES.read_text(encoding="utf-8"):
        return 0
    if "--check" in sys.argv[1:]:
        print("entries.json is not formatted: run `python -m tools.format`")
        return 1
    ENTRIES.write_text(text, encoding="utf-8")
    print("entries.json rewritten")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
