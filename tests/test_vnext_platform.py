"""Comprehensive DOM and platform verification suite for pl-deep-book vNext."""
from __future__ import annotations

from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "verso/site/html-multi"
sys.path.insert(0, str(ROOT / "verso"))

import deep_lean_sources  # noqa: E402
import print_book  # noqa: E402

HANGUL_RE = re.compile(r"[\uac00-\ud7a3\u3131-\u318e]")


class ChapterDOMInspector(HTMLParser):
    """Lightweight HTML inspector collecting classes, IDs, scripts, tables, and SVGs."""

    def __init__(self) -> None:
        super().__init__()
        self.ids: set[str] = set()
        self.duplicate_ids: list[str] = []
        self.scripts: list[str] = []
        self.aside_classes: list[set[str]] = []
        self.has_lean_meta_p = False
        self.has_board_exercise = False
        self.appendix_kinds: list[str] = []
        self.dv2_svg_count = 0
        self.table_scroll_count = 0
        self.passage_count = 0
        self.term_ref_count = 0
        self.mathml_count = 0
        self.math_fallback_count = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = dict(attrs)
        el_id = attr_map.get("id")
        if el_id:
            if el_id in self.ids:
                self.duplicate_ids.append(el_id)
            self.ids.add(el_id)
        classes = set((attr_map.get("class") or "").split())

        if tag == "script" and attr_map.get("src"):
            self.scripts.append(attr_map["src"] or "")
        if tag == "aside":
            self.aside_classes.append(classes)
        if tag == "p" and "lean-meta" in classes:
            self.has_lean_meta_p = True
        if tag == "div" and el_id == "board-exercise" and "proof-exercise" in classes:
            self.has_board_exercise = True
        if tag == "details" and "chapter-appendix" in classes:
            kind = attr_map.get("data-kind")
            if kind:
                self.appendix_kinds.append(kind)
        if tag == "svg" and "dv2" in classes:
            self.dv2_svg_count += 1
        if tag == "div" and "table-scroll" in classes:
            self.table_scroll_count += 1
        if "data-passage" in attr_map:
            self.passage_count += 1
        if "term-ref" in classes:
            self.term_ref_count += 1
        if tag == "math":
            self.mathml_count += 1
        if "math-fallback" in classes or "katex-error" in classes:
            self.math_fallback_count += 1


def chapter_ids() -> list[str]:
    return [
        row.split("|")[0]
        for row in (ROOT / "study/weeks").read_text(encoding="utf-8").strip().splitlines()
    ]


class VNextPlatformTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.cids = chapter_ids()
        assert len(cls.cids) == 43, f"Expected 43 chapters, got {len(cls.cids)}"

    def test_43_chapters_and_workbooks_in_both_editions(self) -> None:
        for edition_label, edition_dir in (("en", SITE), ("ko", SITE / "ko")):
            for cid in self.cids:
                ch_page = edition_dir / f"chapter-{cid}/index.html"
                wb_page = edition_dir / f"workbook-{cid}/index.html"
                self.assertTrue(ch_page.is_file(), f"Missing {edition_label} chapter {cid}")
                self.assertTrue(wb_page.is_file(), f"Missing {edition_label} workbook {cid}")

    def test_all_43_chapters_have_pedagogical_architecture(self) -> None:
        en_svg_chapters = 0
        ko_svg_chapters = 0

        for ko, edition_dir in ((False, SITE), (True, SITE / "ko")):
            lang_name = "ko" if ko else "en"
            dropped_header = "제거한 전제" if ko else "Dropped Premise"
            strategy_lead = "<strong>증명 전략.</strong>" if ko else "<strong>Proof strategy.</strong>"
            warmup_lead = (
                "<strong>작은 예로 먼저 보기.</strong>"
                if ko
                else "<strong>Worked warm-up example.</strong>"
            )

            for cid in self.cids:
                page = edition_dir / f"chapter-{cid}/index.html"
                raw = page.read_text(encoding="utf-8")
                dom = ChapterDOMInspector()
                dom.feed(raw)
                dom.close()

                ctx = f"[{lang_name}:{cid}]"
                self.assertEqual(
                    dom.duplicate_ids,
                    [],
                    f"{ctx} duplicate HTML id attributes: {dom.duplicate_ids}",
                )
                self.assertTrue(
                    any("chapter-guide" in c for c in dom.aside_classes),
                    f"{ctx} missing .chapter-guide",
                )
                self.assertTrue(dom.has_lean_meta_p, f"{ctx} missing p.lean-meta")
                self.assertTrue(
                    any("key-terms" in c for c in dom.aside_classes),
                    f"{ctx} missing .key-terms",
                )
                self.assertTrue(
                    any("annotated-formula" in c for c in dom.aside_classes),
                    f"{ctx} missing .annotated-formula",
                )
                self.assertTrue(dom.has_board_exercise, f"{ctx} missing #board-exercise")
                self.assertEqual(
                    dom.appendix_kinds,
                    ["exercises", "glossary", "sources", "progress"],
                    f"{ctx} wrong 4-drawer endmatter order: {dom.appendix_kinds}",
                )
                self.assertEqual(dom.math_fallback_count, 0, f"{ctx} has unrendered math fallback")
                self.assertGreater(dom.mathml_count, 0, f"{ctx} expected native MathML output")
                self.assertGreater(dom.passage_count, 5, f"{ctx} expected addressable passages")
                self.assertGreaterEqual(
                    dom.table_scroll_count,
                    4,
                    f"{ctx} expected key-terms, comparison, counterexample, and glossary tables",
                )
                self.assertIn(dropped_header, raw, f"{ctx} missing dropped-premise table")
                self.assertIn(strategy_lead, raw, f"{ctx} missing bold Proof strategy lead-in")
                self.assertIn(warmup_lead, raw, f"{ctx} missing bold warm-up lead-in")
                self.assertIn("textbook-feedback", dom.ids, f"{ctx} missing #textbook-feedback")

                # Required reader scripts
                script_Joined = " ".join(dom.scripts)
                for bundle in ("ui-next.js", "composer.js", "study.js", "term-popover.js"):
                    self.assertIn(bundle, script_Joined, f"{ctx} missing script {bundle}")

                # Check reader-location.json
                loc_file = edition_dir / f"chapter-{cid}/reader-location.json"
                self.assertTrue(loc_file.is_file(), f"{ctx} missing reader-location.json")
                loc_data = json.loads(loc_file.read_text(encoding="utf-8"))
                self.assertIn("board-exercise", loc_data["anchors"], f"{ctx} board-exercise not indexed")

                if dom.dv2_svg_count:
                    self.assertEqual(dom.dv2_svg_count, 1, f"{ctx} expected 1 diagram")
                    if ko:
                        ko_svg_chapters += 1
                    else:
                        en_svg_chapters += 1
                        # Ensure English SVG figure has zero untranslated Hangul
                        for fig_m in re.finditer(
                            r'<figure class="pl-figure syntax-figure"[\s\S]*?</figure>',
                            raw,
                        ):
                            self.assertIsNone(
                                HANGUL_RE.search(fig_m.group(0)),
                                f"{ctx} Hangul leaked into English SVG figure",
                            )

        self.assertEqual(en_svg_chapters, 25, f"Expected 25 EN .dv2 diagrams, got {en_svg_chapters}")
        self.assertEqual(ko_svg_chapters, 25, f"Expected 25 KO .dv2 diagrams, got {ko_svg_chapters}")

    def test_static_lean_viewer_and_137_modules(self) -> None:
        lean_dir = SITE / "lean"
        self.assertTrue((lean_dir / "index.html").is_file(), "Missing /lean/index.html")
        self.assertTrue((lean_dir / "source.css").is_file(), "Missing /lean/source.css")
        self.assertTrue((lean_dir / "PLDeep.html").is_file(), "Missing /lean/PLDeep.html")
        self.assertTrue((lean_dir / "PLDeep/Sample.html").is_file(), "Missing Sample.html")

        for lab in ("Twice", "Index", "Bag", "ScopeLab", "OwnershipLab", "FinalLab"):
            self.assertTrue((lean_dir / f"PLDeep/Labs/{lab}.html").is_file(), f"Missing Lab {lab}")
            self.assertTrue((lean_dir / f"PLDeep/Labs/{lab}.lean").is_file(), f"Missing raw Lab {lab}")

        for cid in self.cids:
            mod = deep_lean_sources.cid_to_mod(cid)
            for sub in ("", "Solutions/", "Workbook/"):
                viewer = lean_dir / f"PLDeep/{sub}{mod}.html"
                raw_lean = lean_dir / f"PLDeep/{sub}{mod}.lean"
                self.assertTrue(viewer.is_file(), f"Missing viewer {viewer.relative_to(SITE)}")
                self.assertTrue(raw_lean.is_file(), f"Missing raw lean {raw_lean.relative_to(SITE)}")
            # Chapter Lean module must expose declaration anchors
            ch_viewer_html = (lean_dir / f"PLDeep/{mod}.html").read_text(encoding="utf-8")
            self.assertIn('class="lean-decl-chips"', ch_viewer_html, f"{mod} missing decl chips")

    def test_reader_bundles_indexes_and_pdf_download_menu(self) -> None:
        required_static = (
            "ui-next.js",
            "composer.js",
            "composer.css",
            "study.js",
            "study-math.js",
            "term-popover.js",
            "reader.js",
            "reader.css",
            "command-index.json",
            "xref-index.json",
            "glossary-index.json",
        )
        for edition_dir in (SITE, SITE / "ko"):
            static_dir = edition_dir / "static"
            for asset in required_static:
                self.assertTrue((static_dir / asset).is_file(), f"Missing {asset} in {edition_dir}")

            ui_js = (static_dir / "ui-next.js").read_text(encoding="utf-8")
            self.assertIn("pdf-download-menu", ui_js)
            for vol in ("deep-book-", "deep-book-part1-", "deep-book-part2-", "deep-book-part3-"):
                self.assertIn(vol, ui_js)
            self.assertIn("releases/download/pdf-latest/", ui_js)

            cmds = json.loads((static_dir / "command-index.json").read_text(encoding="utf-8"))
            kinds = {row.get("kind") for row in cmds}
            self.assertTrue({"section", "workbook", "term", "lean"} <= kinds)

            glossary = json.loads((static_dir / "glossary-index.json").read_text(encoding="utf-8"))
            self.assertGreaterEqual(len(glossary.get("terms", {})), 200)

    def test_print_book_builder_configuration(self) -> None:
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

    def test_template_v080_seal_and_translation_sync(self) -> None:
        import subprocess

        manifest = json.loads((ROOT / ".github/template-manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["template_tag"], "v0.8.0")
        self.assertEqual(manifest["template_commit"], "f5cb8019173f06b8cf9f597f8bc769b8b98e4cad")
        book = json.loads((ROOT / ".github/book.json").read_text(encoding="utf-8"))
        self.assertEqual(book["canonical_language"], "ko")
        self.assertEqual(book["manuscript_format"], "markdown-fragments")
        subprocess.run(
            [sys.executable, "-IB", str(ROOT / ".github/check_template_drift.py"), "--strict"],
            cwd=ROOT,
            check=True,
        )
        subprocess.run(
            [sys.executable, str(ROOT / "scripts/check_translation_sync.py"), "--verify"],
            cwd=ROOT,
            check=True,
        )

    def test_lean_viewer_theme_bootstrap_defaults_to_system_dark_mode(self) -> None:
        import subprocess

        for rel in ("lean/index.html", "lean/PLDeep/W01.html"):
            html = (SITE / rel).read_text(encoding="utf-8")
            m = re.search(r"<script data-textbook-theme-sync>(.*?)</script>", html, re.S)
            self.assertIsNotNone(m, f"Missing data-textbook-theme-sync bootstrap in {rel}")
            script_code = m.group(1)

            probe = """
const vm = require('node:vm');
const code = process.env.BOOTSTRAP_CODE;
function runCase({ osDark, forced = false, store = {}, throwStorage = false }) {
  const attrs = new Set();
  const listeners = { dark: [], forced: [], storage: [] };
  const media = {
    dark: { matches: osDark, addEventListener: (_e, fn) => listeners.dark.push(fn) },
    forced: { matches: forced, addEventListener: (_e, fn) => listeners.forced.push(fn) },
  };
  const ctx = {
    document: {
      documentElement: {
        style: { colorScheme: '' },
        hasAttribute: (k) => attrs.has(k),
        toggleAttribute: (k, force) => {
          if (force) attrs.add(k); else attrs.delete(k);
          return attrs.has(k);
        },
      },
    },
    localStorage: {
      getItem: (k) => {
        if (throwStorage) throw new Error('SecurityError');
        return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null;
      },
    },
    matchMedia: (q) => q.includes('forced-colors') ? media.forced : media.dark,
    addEventListener: (e, fn) => { if (e === 'storage') listeners.storage.push(fn); },
  };
  vm.runInNewContext(code, ctx);
  const initial = attrs.has('data-textbook-dark');
  media.dark.matches = !osDark;
  for (const fn of listeners.dark) fn();
  const afterFlip = attrs.has('data-textbook-dark');
  return { initial, afterFlip, colorScheme: ctx.document.documentElement.style.colorScheme };
}
const out = {
  darkNoPref: runCase({ osDark: true }),
  lightNoPref: runCase({ osDark: false }),
  darkExplicitLight: runCase({ osDark: true, store: { 'pl-reader:theme': JSON.stringify('light') } }),
  lightExplicitDark: runCase({ osDark: false, store: { 'pl-reader:theme': JSON.stringify('dark') } }),
  darkForcedColors: runCase({ osDark: true, forced: true }),
  darkBlockedStorage: runCase({ osDark: true, throwStorage: true }),
};
process.stdout.write(JSON.stringify(out));
"""
            raw_out = subprocess.check_output(
                ["node", "-e", probe],
                env={**dict(__import__("os").environ), "BOOTSTRAP_CODE": script_code},
                text=True,
            )
            res = json.loads(raw_out)
            # Dark OS with no saved preference defaults to dark and reacts to OS change
            self.assertEqual(res["darkNoPref"], {"initial": True, "afterFlip": False, "colorScheme": ""})
            self.assertEqual(res["lightNoPref"], {"initial": False, "afterFlip": True, "colorScheme": ""})
            # Explicit saved preference overrides OS
            self.assertEqual(res["darkExplicitLight"], {"initial": False, "afterFlip": False, "colorScheme": "light"})
            self.assertEqual(res["lightExplicitDark"], {"initial": True, "afterFlip": True, "colorScheme": "dark"})
            # Forced colors and blocked storage edge cases
            self.assertEqual(res["darkForcedColors"]["initial"], False)
            self.assertEqual(res["darkBlockedStorage"], {"initial": True, "afterFlip": False, "colorScheme": ""})


if __name__ == "__main__":
    unittest.main()
