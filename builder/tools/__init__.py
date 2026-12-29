"""Tools for keeping `entries.json`, run from the repository as `python -m tools.<name>`."""

from __future__ import annotations

import argparse
from pathlib import Path

from guder import entries as entrieslib
from guder.parse import parse_source

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "source"
PAGE = SOURCE / "etymographien.html"
ENTRIES = ROOT / "entries.json"


def parser(doc: str) -> argparse.ArgumentParser:
    return argparse.ArgumentParser(
        description=doc, formatter_class=argparse.RawDescriptionHelpFormatter
    )


def load() -> tuple[list[dict], dict[int, dict]]:
    """The entries of the page as patched, and `entries.json` by rank."""
    edits = entrieslib.load(ENTRIES)
    return parse_source(PAGE.read_text(encoding="utf-8"), edits), edits
