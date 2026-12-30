"""Unit and smoke verification tests for verso/print_book.py."""
from __future__ import annotations

import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "verso"))

import print_book  # noqa: E402


class PrintBookTests(unittest.TestCase):
    def test_volume_and_chapter_inventory(self) -> None:
        self.assertEqual(print_book.VOLUMES, ("full", "part1", "part2", "part3"))
        self.assertEqual(len(print_book.ALL_CHAPTER_IDS), 43)
        for ko in (False, True):
            full_groups = print_book.publication_groups("full", ko=ko)
            self.assertEqual(len(full_groups), 5)
            ch_sources = [
                s
                for _, grp in full_groups
                for s in grp
                if s.key.startswith("chapter-")
            ]
            self.assertEqual(len(ch_sources), 43)
            for part_id, expected_len in (("part1", 8), ("part2", 29), ("part3", 6)):
                p_groups = print_book.publication_groups(part_id, ko=ko)
                self.assertEqual(len(p_groups), 1)
                self.assertEqual(len(p_groups[0][1]), expected_len)
            smoke_groups = print_book.publication_groups("full", ko=ko, smoke="w01")
            self.assertEqual(len(smoke_groups), 1)
            self.assertEqual(len(smoke_groups[0][1]), 1)

    @unittest.skipUnless(
        os.environ.get("PRINT_BOOK_BROWSER_TESTS") == "1",
        "Set PRINT_BOOK_BROWSER_TESTS=1 to run headless Chromium PDF smoke test",
    )
    def test_smoke_chapter_renders_nonempty_pdfs(self) -> None:
        with TemporaryDirectory() as tmp:
            out_dir = Path(tmp)
            print_book.generate(
                (ROOT / "verso/site/html-multi").resolve(),
                out_dir.resolve(),
                os.environ.get("CHROME_BIN"),
                ("en", "ko"),
                ("full",),
                "w01",
            )
            for lang in ("ko", "en"):
                pdfs = list(out_dir.glob(f"*{lang}*.pdf"))
                self.assertGreaterEqual(len(pdfs), 1, f"Missing {lang} smoke PDF in {out_dir}")
                for pdf in pdfs:
                    self.assertGreater(pdf.stat().st_size, 1024, f"Empty PDF {pdf}")


if __name__ == "__main__":
    unittest.main()
