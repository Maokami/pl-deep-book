"""Passage addressing, bilingual glossary popovers, in-page feedback composer panel,
resolved Q&A margin cards, and command/xref index builders for pl-deep-book."""
from html import escape, unescape
from html.entities import html5
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlencode
import json
import os
import re

from polish import ALIAS_SPAN, STATEMENT_HEAD

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
REPO = "https://github.com/Maokami/pl-deep-book"
SITE_URL = "https://maokami.github.io/pl-deep-book/"
DEFAULT_INTAKE_ENDPOINT = "https://pl-reader-intake.jaeho-jang.workers.dev/submit"


def reader_intake_config() -> tuple[str, str] | None:
    endpoint = os.environ.get("READER_INTAKE_ENDPOINT", "").strip() or DEFAULT_INTAKE_ENDPOINT
    sitekey = os.environ.get("READER_INTAKE_SITEKEY", "").strip()
    if not sitekey:
        return None
    if not re.fullmatch(r"https://pl-reader-intake\.[a-z0-9-]+\.workers\.dev/submit", endpoint):
        raise ValueError("Invalid reader intake Worker URL")
    if not re.fullmatch(r"[A-Za-z0-9_-]{10,100}", sitekey):
        raise ValueError("Invalid reader intake Turnstile site key")
    return endpoint, sitekey


def assign_passage_ids(html: str, page_slug: str) -> str:
    """Assign deterministic id and data-passage attributes to addressable blocks inside <main>."""
    if "<main" not in html or "</main>" not in html:
        return html
    m_open = re.search(r"<main\b[^>]*>", html)
    if not m_open:
        return html
    main_start = m_open.end()
    main_end = html.index("</main>", main_start)
    body = html[main_start:main_end]

    skip_containers = {"aside", "nav", "footer", "table", "thead", "tbody", "tr", "figure", "svg", "fieldset"}
    stack: list[tuple[str, bool]] = []
    void_tags = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

    tag_re = re.compile(r"<(/?)([a-zA-Z0-9]+)\b([^>]*)>")
    out: list[str] = []
    last = 0
    sec_slug = "top"
    seen_sec_slugs: dict[str, int] = {"top": 1}
    used_ids: set[str] = set(re.findall(r'\bid="([^"]+)"', html))
    counter = 0

    for m in tag_re.finditer(body):
        closing, raw_name, attrs = m.group(1), m.group(2).lower(), m.group(3)
        self_closing = attrs.rstrip().endswith("/")

        if not closing and raw_name in ("h2", "h3"):
            id_m = re.search(r'\bid="([^"]+)"', attrs)
            if id_m:
                base_slug = re.sub(r"[^\w-]+", "-", id_m.group(1), flags=re.UNICODE).strip("-")[:36] or "sec"
                occ = seen_sec_slugs.get(base_slug, 0) + 1
                seen_sec_slugs[base_slug] = occ
                sec_slug = base_slug if occ == 1 else f"{base_slug}-{occ}"
                counter = 0

        in_skipped = any(skip for _, skip in stack)
        if not closing and not self_closing and not in_skipped and raw_name in ("p", "pre"):
            cls_m = re.search(r'\bclass="([^"]*)"', attrs)
            classes = set((cls_m.group(1) if cls_m else "").split())
            if not (classes & {"lean-meta", "chapter-shortcuts", "translation-note", "proof-exercise-title"}):
                if "data-passage" not in attrs:
                    counter += 1
                    existing_id = re.search(r'\bid="([^"]+)"', attrs)
                    if existing_id:
                        pid = existing_id.group(1)
                    else:
                        pid = f"{page_slug}-{sec_slug}-p-{counter}"
                        dedup = 2
                        while pid in used_ids:
                            pid = f"{page_slug}-{sec_slug}-p-{counter}-{dedup}"
                            dedup += 1
                        used_ids.add(pid)
                    new_attrs = attrs
                    if not existing_id:
                        new_attrs += f' id="{escape(pid, quote=True)}"'
                    new_attrs += " data-passage"
                    out.append(body[last:m.start()])
                    out.append(f"<{raw_name}{new_attrs}>")
                    last = m.end()

        if not self_closing and raw_name not in void_tags:
            if not closing:
                cls_m = re.search(r'\bclass="([^"]*)"', attrs)
                classes = set((cls_m.group(1) if cls_m else "").split())
                skip_here = (
                    raw_name in skip_containers
                    or bool(classes & {"chapter-guide", "key-terms", "study", "lean-lab", "study-progress-checks"})
                )
                stack.append((raw_name, skip_here))
            else:
                for idx in range(len(stack) - 1, -1, -1):
                    if stack[idx][0] == raw_name:
                        del stack[idx:]
                        break

    out.append(body[last:])
    return html[:main_start] + "".join(out) + html[main_end:]


def slugify_term(name: str) -> str:
    base = re.sub(r"\s*\([^)]*\)$", "", name).split(" / ")[0]
    return re.sub(r"[^a-z0-9]+", "-", base.lower()).strip("-")


def build_glossary_index(chapter_order: list[str]) -> dict:
    evidence_file = HERE / "term-evidence.json"
    raw = json.loads(evidence_file.read_text(encoding="utf-8"))
    entries: dict[str, dict] = {}
    used_slugs: set[str] = set()
    for en_key, row in raw.items():
        base_slug = slugify_term(en_key) or "term"
        slug = base_slug
        suffix = 2
        while slug in used_slugs:
            slug = f"{base_slug}-{suffix}"
            suffix += 1
        used_slugs.add(slug)
        cid = row["first_chapter"]
        ko_term = row["ko"]
        href = f"glossary/index.html#term-{slug}"
        aliases_en = [p.strip() for p in re.sub(r"\s*\([^)]*\)$", "", en_key).split("/") if p.strip()]
        aliases_ko = [p.strip() for p in re.sub(r"\s*\([^)]*\)$", "", ko_term).split("/") if p.strip()]
        entries[slug] = {
            "en": en_key,
            "ko": ko_term,
            "aliases_en": aliases_en,
            "aliases_ko": aliases_ko,
            "meaning_en": row["meaning_en"],
            "meaning_ko": row["meaning_ko"],
            "symbol": None,
            "first_chapter": cid if cid in chapter_order else chapter_order[0],
            "first_href": f"chapter-{cid}/index.html",
            "glossary_href": href,
            "glossary_href_ko": href,
        }
    return {"schema_version": 1, "terms": entries}


def plain_text(fragment: str) -> str:
    return unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def anchor_glossary_page(html: str, entries: dict[str, dict], ko: bool) -> str:
    """Attach id='term-<slug>' to the first matching row of each canonical term on glossary/index.html."""
    by_term: dict[str, str] = {}
    for slug, row in entries.items():
        # On KO glossary, col 1 is Korean and col 2 is English; on EN glossary, col 1 is Korean and col 2 is English!
        by_term.setdefault(row["en"].lower(), slug)
        by_term.setdefault(row["ko"].lower(), slug)

    anchored: set[str] = set()

    def repl(match: re.Match) -> str:
        full_tr, c1, c2 = match.group(0), plain_text(match.group(1)).lower(), plain_text(match.group(2)).lower()
        slug = by_term.get(c2) or by_term.get(c1)
        if slug and slug not in anchored:
            anchored.add(slug)
            return full_tr.replace("<tr>", f'<tr id="term-{slug}">', 1)
        return full_tr

    return re.sub(r"<tr>\s*<td>(.*?)</td>\s*<td>(.*?)</td>", repl, html, flags=re.S)


KO_END = r"(?=(?:들)?(?:은|는|이|가|을|를|에|에서|의|로|으로|와|과|도|만|처럼|부터|까지|이다|다|이며|이고|인|라고|이라고|란|이란|라는|이라는)?(?!\w))"
SKIP_TAGS = {"h1", "h2", "h3", "h4", "h5", "h6", "a", "button", "code", "pre", "figure", "summary", "table", "script", "style", "svg", "textarea", "math"}
SKIP_CLASSES = {"chapter-guide", "key-terms", "annotated-formula", "chapter-appendix", "study", "katex", "math", "display-math", "term-ref", "reader-notes", "lean-meta"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
P_CLOSERS = {
    "address", "article", "aside", "blockquote", "details", "dialog", "div", "dl", "dt", "dd",
    "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6",
    "header", "hgroup", "hr", "li", "main", "menu", "nav", "ol", "p", "pre", "search", "section",
    "table", "ul",
}
REFERENCE = re.compile(r"&(?:#[xX][0-9a-fA-F]+;?|#[0-9]+;?|" + "|".join(sorted(html5, key=len, reverse=True)) + ")")


def _source_offsets(raw: str) -> list[int | None]:
    offsets: list[int | None] = [0]
    cursor = 0
    for ref in REFERENCE.finditer(raw):
        offsets.extend(range(cursor + 1, ref.start() + 1))
        width = len(unescape(ref[0]))
        if width:
            offsets.extend([None] * (width - 1))
            offsets.append(ref.end())
        else:
            offsets[-1] = ref.end()
        cursor = ref.end()
    offsets.extend(range(cursor + 1, len(raw) + 1))
    return offsets


class FirstTermsAnnotator(HTMLParser):
    def __init__(self, entries: dict[str, dict], chapter_order: list[str], cid: str, ko: bool, page: str):
        super().__init__()
        self.page = page
        self.lookup: dict[str, str] = {}
        self.new: set[str] = set()
        unit_idx = chapter_order.index(cid)
        for slug, row in sorted(entries.items(), key=lambda item: chapter_order.index(item[1]["first_chapter"])):
            first_idx = chapter_order.index(row["first_chapter"])
            if first_idx == unit_idx:
                self.new.add(slug)
            elif first_idx > unit_idx:
                break
            for alias in row["aliases_ko" if ko else "aliases_en"]:
                if len(alias) >= 2:
                    self.lookup[alias.lower()] = slug
        phrases = sorted(self.lookup, key=len, reverse=True)
        end = KO_END if ko else r"(?ai:es|s)?(?!\w)"
        self.pattern = re.compile(r"(?<!\w)((?ai:" + "|".join(map(re.escape, phrases)) + r"))" + end) if phrases else None
        self.seen: set[str] = set()
        self.recalls = 0
        self.stack: list[tuple[str, bool]] = []
        self.lines = [0] + [m.end() for m in re.finditer("\n", page)]
        self.edits: list[tuple[int, int, str]] = []

    def _close_in_scope(self, targets: set[str], boundaries: set[str]) -> None:
        for i in range(len(self.stack) - 1, -1, -1):
            tag = self.stack[i][0]
            if tag in boundaries:
                break
            if tag in targets:
                del self.stack[i:]
                break

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in P_CLOSERS:
            self._close_in_scope({"p"}, {"button", "table", "td", "th", "svg", "foreignobject"})
        if tag == "li":
            self._close_in_scope({"li"}, {"ol", "ul", "menu"})
        if tag not in VOID:
            classes = (dict(attrs).get("class") or "").split()
            self.stack.append((tag, tag in SKIP_TAGS or not SKIP_CLASSES.isdisjoint(classes)))

    def handle_endtag(self, tag: str) -> None:
        self._close_in_scope({tag}, set())

    def handle_data(self, data: str) -> None:
        if not self.pattern or not data.strip():
            return
        tags = [tag for tag, _ in self.stack]
        if "main" not in tags or any(skip for _, skip in self.stack):
            return
        line, col = self.getpos()
        offset = self.lines[line - 1] + col
        offsets = None
        if not self.page.startswith(data, offset):
            end_lt = self.page.find("<", offset)
            offsets = _source_offsets(self.page[offset : end_lt if end_lt >= 0 else None])
        for match in self.pattern.finditer(data):
            start, end = match.span()
            if offsets is not None:
                s_off, e_off = offsets[start], offsets[end]
                if s_off is None or e_off is None:
                    continue
                start, end = s_off, e_off
            start += offset
            end += offset
            slug = self.lookup[match[1].lower()]
            is_new = slug in self.new
            if slug in self.seen or (not is_new and self.recalls >= 12):
                continue
            self.seen.add(slug)
            if not is_new:
                self.recalls += 1
            tag_name, kind = ("dfn", "new") if is_new else ("span", "recall")
            markup = (
                f'<{tag_name} class="term-ref term-ref--{kind}" data-term-id="{slug}">'
                f"{self.page[start:end]}</{tag_name}>"
            )
            self.edits.append((start, end, markup))


def annotate_terms_across_site(site: Path, chapter_order: list[str]) -> dict:
    index = build_glossary_index(chapter_order)
    entries = index["terms"]
    for ko, edition in ((False, site), (True, site / "ko")):
        glossary_page = edition / "glossary/index.html"
        if glossary_page.is_file():
            glossary_page.write_text(
                anchor_glossary_page(glossary_page.read_text(encoding="utf-8"), entries, ko),
                encoding="utf-8",
            )
        for cid in chapter_order:
            ch_file = edition / f"chapter-{cid}/index.html"
            if not ch_file.is_file():
                continue
            raw_html = ch_file.read_text(encoding="utf-8")
            parser = FirstTermsAnnotator(entries, chapter_order, cid, ko, raw_html)
            parser.feed(raw_html)
            parser.close()
            updated = raw_html
            for start, end, markup in reversed(parser.edits):
                updated = updated[:start] + markup + updated[end:]
            if 'data-term-id="' in updated and 'src="static/term-popover.js"' not in updated:
                updated = updated.replace("</head>", '<script defer="defer" src="static/term-popover.js"></script></head>', 1)
            ch_file.write_text(updated, encoding="utf-8")

    payload = json.dumps(index, ensure_ascii=False, indent=2) + "\n"
    for edition in (site, site / "ko"):
        (edition / "static").mkdir(parents=True, exist_ok=True)
        (edition / "static/glossary-index.json").write_text(payload, encoding="utf-8")
    return index


def build_study_feedback_panel(
    *,
    cid: str,
    title: str,
    revision: str,
    ko: bool,
    intake: tuple[str, str] | None,
) -> str:
    def label(en_text: str, ko_text: str) -> str:
        return ko_text if ko else en_text

    session = cid.upper()
    slug = f"chapter-{cid}"
    tag = f"Chapter {cid}"
    chapter_url = f"{SITE_URL}{'ko/' if ko else ''}{slug}/"

    def gh_url(subpath: str, **fields: str) -> str:
        return escape(f"{REPO}/{subpath}?{urlencode(fields)}", quote=True)

    def issue_url(mode: str, prompt: str) -> str:
        body = (
            f"{prompt}\n\n{chapter_url}\n\nSession: {cid}\n\n"
            f"Chapter: {title}\n\nEdition: {'ko' if ko else 'en'}\n\nRevision: {revision}\n\nKind: {mode}\n"
        )
        return gh_url("issues/new", title=f"[{tag}] ", template=f"{mode}.md", body=body)

    ask_href = issue_url("question", label("What would you like to ask?", "무엇이 궁금한가요?"))
    corr_href = issue_url("correction", label("Current wording and suggested change:", "현재 문구와 제안하는 수정:"))
    all_feedback = gh_url("issues", q=f'is:issue label:"textbook feedback" "{cid}"')
    discussions = gh_url("discussions", discussions_q=f'"{session}"')
    source_rel = f"content/{cid}.md" if ko else f"translations/en/content/{cid}.md"
    intake_attrs = (
        f' data-intake-endpoint="{escape(intake[0], quote=True)}" data-intake-sitekey="{escape(intake[1], quote=True)}"'
        if intake
        else ""
    )

    return (
        f'<aside class="study" id="textbook-feedback" lang="{label("en", "ko")}" '
        f'data-chapter="{escape(cid, quote=True)}" data-session="{escape(session, quote=True)}" '
        f'data-slug="{escape(slug, quote=True)}" data-tag="{escape(tag, quote=True)}" '
        f'data-revision="{escape(revision, quote=True)}" aria-labelledby="study-together"{intake_attrs}>'
        f'<h2 id="study-together" tabindex="-1">{label("Questions and feedback", "질문과 의견")}</h2>'
        f'<div class="study-actions">'
        f'<a data-compose="question" data-feedback-kind="question" href="{ask_href}">{label("Ask a question", "질문 남기기")}</a>'
        f'<a data-compose="correction" data-feedback-kind="correction" href="{corr_href}">{label("Suggest a correction", "정정 제안")}</a>'
        f'<button type="button" class="passage-picker" hidden>{label("Choose a passage", "문단 선택")}</button>'
        f"</div>"
        f'<div id="chapter-discussion" tabindex="-1"></div>'
        f'<details class="saved" hidden><summary>{label("Saved passages", "저장한 문단")}</summary><div></div></details>'
        f'<div class="study-meta"><details class="feedback-progress"><summary>{label("Manuscript & community", "원고 이력 및 토론")}</summary>'
        f'<p><a href="{all_feedback}">{label("All chapter feedback", "이 장의 의견 전체")}</a> · '
        f'<a href="{discussions}">{label("Chapter discussions", "장별 읽기 토론")}</a></p>'
        f'<p><a class="source-revision" href="{REPO}/blob/main/{source_rel}">{label("Manuscript", "원고")} {escape(revision[:7])}</a> · '
        f'<a href="{REPO}/commits/main/{source_rel}">{label("Chapter history", "원고 변경 이력")}</a> · '
        f'<a lang="ko" href="{REPO}/blob/main/docs/feedback-maintenance.ko.md">정정 검토 안내</a></p></details>'
        f'<a class="reader-guide" lang="ko" href="{REPO}/blob/main/docs/reader-guide.ko.md">웹 리더 이용 안내</a></div>'
        f"</aside>"
        f'<script defer src="static/composer.js"></script>'
        f'<script defer src="static/study.js"></script>'
    )


def inject_open_notes(html: str, cid: str, ko: bool, notes_file: Path | None = None) -> str:
    """Inject resolved/open Q&A cards (.reader-notes) into chapter HTML when feedback/open-notes.json has items."""
    if notes_file is None:
        notes_file = ROOT / "feedback/open-notes.json"
    if not notes_file.is_file():
        return html
    try:
        payload = json.loads(notes_file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return html
    items = [
        item for item in payload.get("items", [])
        if str(item.get("chapter", "")).lower() == cid and item.get("anchor")
    ]
    if not items:
        return html

    by_anchor: dict[str, list[dict]] = {}
    for item in items:
        by_anchor.setdefault(str(item["anchor"]), []).append(item)

    for anchor, group in by_anchor.items():
        escaped_id = re.escape(anchor)
        target_m = re.search(rf'(<(?P<tag>p|pre|h[123])\b[^>]*\bid="{escaped_id}"[^>]*>.*?</(?P=tag)>)', html, re.S)
        if not target_m:
            continue
        count = len(group)
        badge_text = f"독자 질문 {count}" if ko else f"{count} reader note" + ("s" if count != 1 else "")
        li_chunks = []
        for entry in group:
            num = int(entry.get("number", 0))
            author = escape(str(entry.get("credit") or ("익명 독자" if ko else "Anonymous reader")))
            title = escape(str(entry.get("title", "")))
            excerpt_text = escape(str(entry.get("text", "")))
            answer = escape(str(entry.get("answer", "")))
            url = escape(str(entry.get("url", f"{REPO}/issues/{num}")), quote=True)
            answer_html = (
                f'<div class="reader-note-answer"><div class="reader-note-excerpt">{answer}</div></div>'
                if answer
                else ""
            )
            li_chunks.append(
                f'<li class="reader-note-item" id="reader-note-issues-{num}" data-issue="{num}">'
                f'<div class="reader-note-item-head"><div class="reader-note-item-who">'
                f'<span class="reader-note-author">{author}</span></div></div>'
                f'<div class="reader-note-summary">{title}</div>'
                f'<div class="reader-note-excerpt">{excerpt_text}</div>'
                f"{answer_html}"
                f'<div class="reader-note-meta"><a href="{url}" target="_blank" rel="noopener noreferrer">#{num} ↗</a></div>'
                f"</li>"
            )
        card_html = (
            f'<div class="reader-notes" data-notes-for="{escape(anchor, quote=True)}">'
            f'<button type="button" class="reader-note-marker">'
            f'<span class="reader-note-count">{count}</span>'
            f'<span class="reader-note-marker-label">{escape(badge_text)}</span></button>'
            f'<div class="reader-note-card" hidden>'
            f'<div class="reader-note-card-header">'
            f'<span class="reader-note-badge">{"독자 Q&A" if ko else "Reader Q&A"}</span>'
            f'<span class="reader-note-card-count">{escape(badge_text)}</span>'
            f'<button type="button" class="reader-note-close" aria-label="{"닫기" if ko else "Close"}">×</button></div>'
            f'<ul class="reader-note-list">{"".join(li_chunks)}</ul>'
            f'<button type="button" class="reader-note-return">{"본문으로" if ko else "Back to passage"}</button>'
            f"</div></div>"
        )
        html = html[: target_m.end()] + card_html + html[target_m.end() :]
    return html


BLOCK_RE = re.compile(r'<(h[123]|p)\b[^>]*?\bid="([^"]+)"([^>]*)>(.*?)</\1>', re.S)
MATH_ANNOTATION_RE = re.compile(
    r'<span class="katex"><math\b[^>]*>.*?<annotation[^>]*>(.*?)</annotation>.*?</math></span>|'
    r'<code class="math (?:inline|display)">(.*?)</code>',
    re.S,
)


def _clean_excerpt(fragment: str) -> str:
    def _math_repl(m: re.Match) -> str:
        tex = m.group(1) if m.group(1) is not None else m.group(2)
        return f"${unescape(tex)}$"

    text = plain_text(MATH_ANNOTATION_RE.sub(_math_repl, fragment)).replace("🔗", "")
    text = " ".join(text.split())
    if len(text) <= 360:
        return text
    stop = text.find(" ", 340)
    return text[:stop] + "…" if 0 < stop < len(text) else text[:360] + "…"


def build_reader_indexes(
    site: Path,
    all_paths: list[str],
    korean_only: set[str],
    glossary_data: dict,
    lean_decls_by_url: dict[str, list[str]],
) -> None:
    commands: dict[str, dict] = {}
    refs: dict[str, dict] = {}

    for lang, edition, prefix in (("en", site, ""), ("ko", site / "ko", "ko/")):
        for slug_path in all_paths:
            if lang == "en" and slug_path in korean_only:
                continue
            page_file = edition / slug_path / "index.html"
            if not page_file.is_file():
                continue
            raw_html = page_file.read_text(encoding="utf-8")
            main = raw_html.partition("<main")[2].partition(">")[2].partition('<aside class="study"')[0].partition("</main>")[0]
            rel_href_base = f"{slug_path}/index.html"
            kind = (
                "workbook"
                if slug_path.startswith("workbook-")
                else "section"
                if slug_path.startswith("chapter-")
                else "page"
            )
            badge = (
                slug_path.removeprefix("chapter-").upper() + " · "
                if slug_path.startswith("chapter-")
                else slug_path.removeprefix("workbook-").upper() + " · "
                if slug_path.startswith("workbook-")
                else ""
            )
            section = ""
            for block in BLOCK_RE.finditer(main):
                tag, anchor, attrs, body = block.groups()
                href = f"{rel_href_base}#{anchor}"
                if tag != "p":
                    section = anchor
                    row = commands.setdefault(href, {"href": href, "kind": kind})
                    label_txt = _clean_excerpt(body)
                    row[lang] = (badge + label_txt) if tag == "h1" else (badge + label_txt if badge else label_txt)
                    # Also populate xref preview for H1/H2/H3 headings so cross-chapter links preview cleanly!
                    refs[prefix + href] = {
                        "title": row[lang],
                        "number": badge.rstrip(" ·"),
                        "section": section,
                        "summary": label_txt,
                    }
                    continue
                stmt = STATEMENT_HEAD.match(body)
                if "data-passage" not in attrs or not stmt:
                    continue
                head, _, rest = body.partition("</strong>")
                title_txt = _clean_excerpt(head)
                row = commands.setdefault(href, {"href": href, "kind": "result", "number": stmt["num"]})
                row[lang] = badge + title_txt
                refs[prefix + href] = {
                    "title": badge + title_txt,
                    "number": stmt["num"],
                    "section": section,
                    "summary": _clean_excerpt(rest) or title_txt,
                }

    for term in glossary_data["terms"].values():
        href = term["glossary_href"]
        commands[href] = {"kind": "term", "href": href, "en": f"{term['en']} ({term['ko']})", "ko": f"{term['ko']} ({term['en']})"}

    for lean_url, decls in sorted(lean_decls_by_url.items()):
        mod_label = lean_url.removeprefix("lean/").removesuffix(".html").replace("/", ".")
        commands[lean_url] = {"kind": "lean", "href": lean_url, "en": mod_label, "ko": mod_label}
        for d in decls:
            d_href = f"{lean_url}#{d}"
            full_name = f"{mod_label}.{d}"
            commands[d_href] = {"kind": "lean", "href": d_href, "en": full_name, "ko": full_name}

    cmd_json = json.dumps(list(commands.values()), ensure_ascii=False, separators=(",", ":")) + "\n"
    xref_json = json.dumps(refs, ensure_ascii=False, separators=(",", ":")) + "\n"
    for edition in (site, site / "ko"):
        (edition / "static").mkdir(parents=True, exist_ok=True)
        (edition / "static/command-index.json").write_text(cmd_json, encoding="utf-8")
        (edition / "static/xref-index.json").write_text(xref_json, encoding="utf-8")

    # Also write empty/current open-notes.json & reader-notes.json snapshots at site root
    notes_src = ROOT / "feedback/open-notes.json"
    notes_payload = (
        notes_src.read_text(encoding="utf-8")
        if notes_src.is_file()
        else json.dumps({"schema_version": 1, "items": []}, indent=2) + "\n"
    )
    (site / "open-notes.json").write_text(notes_payload, encoding="utf-8")
    (site / "reader-notes.json").write_text(notes_payload, encoding="utf-8")
