"""Verify publication links, inventory, and absence of private source material."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "verso/site/html-multi"
PREFIX = "/pl-deep-book/"
ORIGIN = "https://pages-check.example"
PRIVATE = re.compile(
    rb"(?:(?<![\w./-])/(?:root|workspaces?|home/[^/\s]+)/|file:///|"
    rb"\b[a-z_-]+_session_id:|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|"
    rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{35,}|sk-proj-[A-Za-z0-9_-]{30,})\b)",
    re.IGNORECASE,
)


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.base = None
        self.ids = set()
        self.links = []
        self.feed(path.read_text())

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "base":
            self.base = attrs.get("href")
            return
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        self.links.extend(attrs[key] for key in ("href", "src") if attrs.get(key))


def scan(files, directory, failures):
    for path in files:
        relative = path.relative_to(directory)
        if path.is_symlink() or path.suffix.lower() in {".pdf", ".zip"} or path.name in {"AGENTS.md", "CLAUDE.md"}:
            failures.add(f"Forbidden publication file: {relative}")
        if path.is_file() and PRIVATE.search(path.read_bytes()):
            failures.add(f"Private path or credential marker: {relative}")


def verify():
    failures = set()
    tracked = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")[:-1]
    scan([ROOT / path for path in tracked if path != "scripts/check-publication.py"], ROOT, failures)
    scan([file for file in SITE.rglob("*") if file.is_file()], SITE, failures)
    documents = {path: Document(path) for path in SITE.rglob("*.html")}
    link_count = 0
    for page, doc in documents.items():
        url = ORIGIN + PREFIX + page.relative_to(SITE).as_posix()
        base = urljoin(url, doc.base or "")
        for href in doc.links:
            parsed = urlsplit(urljoin(base, href))
            if parsed.netloc != urlsplit(ORIGIN).netloc:
                continue
            link_count += 1
            path = unquote(parsed.path)
            if not path.startswith(PREFIX):
                failures.add(f"Site prefix lost: {page.relative_to(SITE)} → {href}")
                continue
            target = SITE / path[len(PREFIX):]
            if target.is_dir():
                target /= "index.html"
            if not target.is_file():
                failures.add(f"Missing target: {page.relative_to(SITE)} → {href}")
            elif parsed.fragment and target in documents and unquote(parsed.fragment) not in documents[target].ids:
                failures.add(f"Missing anchor: {page.relative_to(SITE)} → {href}")
    for edition in (SITE, SITE / "ko"):
        chapters = list(edition.glob("chapter-*/index.html"))
        exercises = list(edition.glob("workbook-*/index.html"))
        if (len(chapters), len(exercises)) != (43, 43):
            failures.add(f"{edition.name}: wrong number of chapters or workbooks")
        if not (edition / "search-book.json").is_file():
            failures.add(f"{edition.name}: missing search index")
        notices = edition / "static/THIRD-PARTY-NOTICES.txt"
        if not notices.is_file() or "TERMS AND CONDITIONS FOR USE" not in notices.read_text():
            failures.add(f"{edition.name}: missing Verso redistribution notice")
    print(f"{len(documents)} HTML files, {link_count} same-site links")
    if failures:
        raise SystemExit("\n".join(sorted(failures)))


if __name__ == "__main__":
    verify()
