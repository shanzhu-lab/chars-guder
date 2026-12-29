"""The license of Guder's prose, which `characters.json` and `signifika.json` adapt.

His blog says, at the foot of the page of the Etymographien and on its front page: "Unless otherwise stated on
the respective page, blog posts written by Andreas Guder are licensed under the Creative
Commons Attribution-ShareAlike 4.0 International License (CC BY-SA 4.0)." An adaptation is
under the same license, credits him, links the license and says what was changed
(Section 3 of CC BY-SA 4.0): `meta` of both files carries all three, and so does `NOTICE.md`.
"""

from __future__ import annotations

AUTHOR = "Andreas Guder 顾安达"
LICENSE = "CC-BY-SA-4.0"
LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/"
REPOSITORY = "https://github.com/shanzhu-lab/chars-guder"


def notice(work: str, changes: str) -> str:
    """The notice of an adaptation of `work` that CC BY-SA 4.0 asks for, with its `changes`."""
    return (
        f"Adapted from {work} by {AUTHOR}, under CC BY-SA 4.0 ({LICENSE_URL}): {changes} "
        f"Changed by chars-guder ({REPOSITORY}), and under CC BY-SA 4.0 as well."
    )
