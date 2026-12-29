"""List every slip in Guder's prose that `entries.json` sets right, for proofreading.

    python -m tools.patches

One line per fix: the Nr., the headword, the prose as printed and as meant.
"""

from guder import entries

from . import ENTRIES


def main() -> int:
    n = 0
    for rank, entry in sorted(entries.load(ENTRIES).items()):
        for wrong, right in entry.get("patch") or []:
            print(f"Nr.{rank} {entry['char']}\t{wrong!r} -> {right!r}")
            n += 1
    print(f"\n{n} fixes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
