"""Unit tests for scripts/sync_open_notes.py and deep_enhancements.inject_open_notes()."""
from __future__ import annotations

import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock
import urllib.error
import urllib.parse

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "verso"))

import deep_enhancements  # noqa: E402
import sync_open_notes  # noqa: E402


class _FakeHTTPResponse(io.BytesIO):
    def __init__(self, payload: object, headers: dict[str, str] | None = None) -> None:
        super().__init__(json.dumps(payload, ensure_ascii=False).encode("utf-8"))
        self.headers = headers or {}

    def __enter__(self) -> "_FakeHTTPResponse":
        return self

    def __exit__(self, exc_type: object, exc: object, tb: object) -> bool:
        self.close()
        return False


class SyncOpenNotesTests(unittest.TestCase):
    def test_percent_encoded_hangul_anchor_decodes_and_matches_inject_open_notes(self) -> None:
        hangul_id = "chapter-w01-이-장에서-할-일-p-1"
        encoded_fragment = urllib.parse.quote(hangul_id, safe="-")
        self.assertIn("%EC%9D%B4", encoded_fragment)

        issue = {
            "number": 42,
            "state": "closed",
            "title": "[Chapter w01] 판단과 함수 그래프 질문",
            "body": (
                "판단과 검사기의 종료 조건 차이가 궁금합니다.\n\n"
                f"https://maokami.github.io/pl-deep-book/ko/chapter-w01/#{encoded_fragment}\n\n"
                "Session: w01\n\n"
                "Credit: 김독자\n"
            ),
            "html_url": "https://github.com/Maokami/pl-deep-book/issues/42",
        }
        parsed = sync_open_notes.parse_issue(issue, include_resolved=True)
        self.assertIsNotNone(parsed)
        assert parsed is not None
        self.assertEqual(parsed["chapter"], "w01")
        self.assertEqual(parsed["anchor"], hangul_id)
        self.assertEqual(parsed["credit"], "김독자")

        with tempfile.TemporaryDirectory() as tmp:
            notes_path = Path(tmp) / "open-notes.json"
            notes_path.write_text(
                json.dumps({"schema_version": 1, "items": [parsed]}, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            ko_w01_file = ROOT / "verso/site/html-multi/ko/chapter-w01/index.html"
            if ko_w01_file.is_file():
                sample_html = ko_w01_file.read_text(encoding="utf-8")
            else:
                sample_html = (
                    "<main>"
                    f'<h2 id="이-장에서-할-일">이 장에서 할 일</h2>'
                    f'<p id="{hangul_id}" data-passage>본문 문단입니다.</p>'
                    "</main>"
                )
            injected = deep_enhancements.inject_open_notes(
                sample_html,
                "w01",
                ko=True,
                notes_file=notes_path,
            )
            self.assertIn(f'class="reader-notes" data-notes-for="{hangul_id}"', injected)
            self.assertIn('id="reader-note-issues-42"', injected)
            self.assertIn("김독자", injected)

    def test_multipage_pagination_collects_over_100_issues_via_page_numbers(self) -> None:
        total = 135
        all_raw = [
            {
                "number": num,
                "state": "open" if num % 2 else "closed",
                "title": f"[Chapter w01] Note {num}",
                "body": (
                    f"Question body {num}\n\n"
                    "https://maokami.github.io/pl-deep-book/ko/chapter-w01/"
                    "#chapter-w01-%EC%9D%B4-%EC%9E%A5%EC%97%90%EC%84%9C-%ED%95%A0-%EC%9D%BC-p-1\n\n"
                    "Session: w01\n"
                ),
            }
            for num in range(total, 0, -1)
        ]
        requested_urls: list[str] = []

        def fake_urlopen(req: urllib.request.Request, timeout: int = 15) -> _FakeHTTPResponse:
            requested_urls.append(req.full_url)
            parsed_url = urllib.parse.urlparse(req.full_url)
            qs = urllib.parse.parse_qs(parsed_url.query)
            page = int(qs["page"][0])
            per_page = int(qs["per_page"][0])
            start = (page - 1) * per_page
            return _FakeHTTPResponse(all_raw[start : start + per_page])

        with tempfile.TemporaryDirectory() as tmp:
            out_file = Path(tmp) / "open-notes.json"
            with (
                mock.patch("urllib.request.urlopen", side_effect=fake_urlopen),
                mock.patch.object(
                    sys,
                    "argv",
                    [
                        "sync_open_notes.py",
                        "--output",
                        str(out_file),
                        "--repo",
                        "Maokami/pl-deep-book",
                        "--include-resolved",
                    ],
                ),
            ):
                rc = sync_open_notes.main()

            self.assertEqual(rc, 0)
            self.assertEqual(len(requested_urls), 2)
            self.assertIn("per_page=100&page=1", requested_urls[0])
            self.assertIn("per_page=100&page=2", requested_urls[1])

            saved = json.loads(out_file.read_text(encoding="utf-8"))
            self.assertEqual(len(saved["items"]), total)
            self.assertEqual([item["number"] for item in saved["items"]], list(range(1, total + 1)))
            self.assertTrue(
                all(item["anchor"] == "chapter-w01-이-장에서-할-일-p-1" for item in saved["items"])
            )

    def test_multipage_pagination_follows_link_rel_next_and_keeps_snapshot_on_midpage_error(self) -> None:
        page1 = [
            {
                "number": i,
                "state": "open",
                "title": f"[Chapter m2-1] Page1 #{i}",
                "body": f"Body {i}\n\nSession: m2-1\n",
            }
            for i in range(1, 101)
        ]
        page2 = [
            {
                "number": i,
                "state": "closed",
                "title": f"[Chapter m2-1] Page2 #{i}",
                "body": f"Body {i}\n\nSession: m2-1\n",
            }
            for i in range(101, 121)
        ]
        next_link = (
            '<https://api.github.com/repos/Maokami/pl-deep-book/issues'
            '?labels=textbook%20feedback&state=all&per_page=100&page=2>; rel="next", '
            '<https://api.github.com/repos/Maokami/pl-deep-book/issues'
            '?labels=textbook%20feedback&state=all&per_page=100&page=2>; rel="last"'
        )
        last_link = (
            '<https://api.github.com/repos/Maokami/pl-deep-book/issues'
            '?labels=textbook%20feedback&state=all&per_page=100&page=1>; rel="prev"'
        )

        responses = [
            _FakeHTTPResponse(page1, headers={"Link": next_link}),
            _FakeHTTPResponse(page2, headers={"Link": last_link}),
        ]
        with mock.patch("urllib.request.urlopen", side_effect=responses):
            collected = sync_open_notes.fetch_issues("Maokami/pl-deep-book", token="tok-123")
        self.assertEqual(len(collected), 120)

        # Mid-pagination failure on page 2 must NOT clobber existing snapshot with partial page 1
        with tempfile.TemporaryDirectory() as tmp:
            out_file = Path(tmp) / "open-notes.json"
            existing_snapshot = (
                json.dumps(
                    {"schema_version": 1, "items": [{"number": 7, "chapter": "w01", "anchor": "chapter-w01"}]},
                    indent=2,
                )
                + "\n"
            )
            out_file.write_text(existing_snapshot, encoding="utf-8")

            def fail_on_page_2(req: urllib.request.Request, timeout: int = 15) -> _FakeHTTPResponse:
                if "page=2" in req.full_url:
                    raise urllib.error.URLError("page 2 upstream failure")
                return _FakeHTTPResponse(page1, headers={"Link": next_link})

            with (
                mock.patch("urllib.request.urlopen", side_effect=fail_on_page_2),
                mock.patch.object(
                    sys,
                    "argv",
                    [
                        "sync_open_notes.py",
                        "--output",
                        str(out_file),
                        "--include-resolved",
                        "--allow-api-failure",
                    ],
                ),
            ):
                rc = sync_open_notes.main()
            self.assertEqual(rc, 0)
            self.assertEqual(out_file.read_text(encoding="utf-8"), existing_snapshot)


if __name__ == "__main__":
    unittest.main()
