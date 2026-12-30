#!/usr/bin/env python3
"""Synchronize public reader feedback Issues and resolved answers into feedback/open-notes.json."""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = ROOT / "feedback/open-notes.json"
DEFAULT_REPO = "Maokami/pl-deep-book"
CHAPTER_RE = re.compile(
    r"^(?:w0[1-8]|m2-[1-4]|m3-[1-6]|m4-[1-5]|m5-[1-6]|m[67]-[1-3]|m8-[12]|tb-[1-6])$",
    re.I,
)
URL_ANCHOR_RE = re.compile(
    r"https://maokami\.github\.io/pl-deep-book/(?:ko/)?chapter-([a-z0-9-]+)/(?:index\.html)?#([^\s<>]+)",
    re.I,
)
NEXT_LINK_RE = re.compile(r'<([^>]+)>;\s*rel="next"')
PER_PAGE = 100
SESSION_LINE_RE = re.compile(r"^(?:Session|Chapter):\s*([A-Za-z0-9-]+)\s*$", re.M)
CREDIT_LINE_RE = re.compile(r"^Credit:\s*(.+?)\s*$", re.M)


def parse_issue(issue: dict, include_resolved: bool) -> dict | None:
    if issue.get("pull_request"):
        return None
    state = issue.get("state", "open")
    if state != "open" and not include_resolved:
        return None
    body = str(issue.get("body") or "")
    url_m = URL_ANCHOR_RE.search(body)
    sec_m = SESSION_LINE_RE.search(body)
    chapter = (url_m.group(1) if url_m else (sec_m.group(1) if sec_m else "")).lower()
    if not CHAPTER_RE.fullmatch(chapter):
        return None
    raw_anchor = urllib.parse.unquote(url_m.group(2)).strip() if url_m else ""
    anchor = raw_anchor or f"chapter-{chapter}"
    credit_m = CREDIT_LINE_RE.search(body)
    raw_title = str(issue.get("title") or "").strip()
    clean_title = re.sub(r"^\[[^\]]+\]\s*", "", raw_title).strip() or raw_title
    first_para = body.split("\n\n", 1)[0].strip()[:360]
    return {
        "number": int(issue["number"]),
        "chapter": chapter,
        "anchor": anchor,
        "state": state,
        "title": clean_title,
        "text": first_para,
        "credit": credit_m.group(1).strip()[:40] if credit_m else "",
        "url": str(issue.get("html_url") or f"https://github.com/{DEFAULT_REPO}/issues/{issue['number']}"),
    }


def fetch_issues(repo: str, token: str | None, per_page: int = PER_PAGE) -> list[dict]:
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "pl-deep-book-sync",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    page = 1
    next_url: str | None = (
        f"https://api.github.com/repos/{repo}/issues"
        f"?labels=textbook%20feedback&state=all&per_page={per_page}&page={page}"
    )
    all_issues: list[dict] = []
    while next_url:
        req = urllib.request.Request(next_url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            batch = json.loads(resp.read().decode("utf-8"))
            link_header = resp.headers.get("Link", "") if getattr(resp, "headers", None) else ""
        if not isinstance(batch, list):
            raise ValueError("Expected JSON list from GitHub Issues API")
        if not batch:
            break
        all_issues.extend(batch)
        if link_header:
            m = NEXT_LINK_RE.search(link_header)
            next_url = m.group(1) if m else None
        elif len(batch) < per_page:
            next_url = None
        else:
            page += 1
            next_url = (
                f"https://api.github.com/repos/{repo}/issues"
                f"?labels=textbook%20feedback&state=all&per_page={per_page}&page={page}"
            )
    return all_issues


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--repo", default=os.environ.get("GITHUB_REPOSITORY", DEFAULT_REPO))
    parser.add_argument("--include-resolved", action="store_true")
    parser.add_argument("--allow-api-failure", action="store_true")
    parser.add_argument("--offline", action="store_true", help="Ensure valid open-notes.json without network calls")
    args = parser.parse_args()

    args.output.parent.mkdir(parents=True, exist_ok=True)
    previous = (
        args.output.read_text(encoding="utf-8")
        if args.output.is_file()
        else json.dumps({"schema_version": 1, "items": []}, indent=2) + "\n"
    )

    if args.offline:
        if not args.output.is_file():
            args.output.write_text(previous, encoding="utf-8")
        return 0

    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    try:
        raw_issues = fetch_issues(args.repo, token)
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        if args.allow_api_failure:
            print(f"Warning: keeping existing reader notes snapshot ({exc})", file=sys.stderr)
            if not args.output.is_file():
                args.output.write_text(previous, encoding="utf-8")
            return 0
        raise

    items = [
        parsed
        for issue in raw_issues
        if (parsed := parse_issue(issue, include_resolved=args.include_resolved)) is not None
    ]
    items.sort(key=lambda r: (r["chapter"], r["number"]))
    payload = json.dumps({"schema_version": 1, "items": items}, ensure_ascii=False, indent=2) + "\n"
    changed = payload != previous
    args.output.write_text(payload, encoding="utf-8")
    gh_out = os.environ.get("GITHUB_OUTPUT")
    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as fh:
            fh.write(f"changed={'true' if changed else 'false'}\n")
    print(f"Synced {len(items)} reader notes (changed={changed}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
