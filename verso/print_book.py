# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.65.2", "pypdf==7.1.1"]
# ///
"""MathML-compatible 2-pass A4 PDF builder for pl-deep-book (《프로그램을 읽는 수학》).

Generates full-book and Part I–III PDFs in both Korean and English editions:
  - deep-book-{ko,en}.pdf
  - deep-book-part1-{ko,en}.pdf
  - deep-book-part2-{ko,en}.pdf
  - deep-book-part3-{ko,en}.pdf
"""
import argparse
import json
import os
from contextlib import contextmanager
from dataclasses import dataclass
from functools import partial
from hashlib import sha256
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PUBLIC_SITE = "https://maokami.github.io/pl-deep-book"
VOLUMES = ("full", "part1", "part2", "part3")

PART_SPEC = (
    (
        "part1",
        "Part I · 증명의 기초와 귀납 구조 (W01–W08)",
        "Part I · Foundations of Proof & Inductive Structure (W01–W08)",
        ("w01", "w02", "w03", "w04", "w05", "w06", "w07", "w08"),
    ),
    (
        "part2",
        "Part II · 핵심 프로그래밍 언어 이론 (M2–M8)",
        "Part II · Core Programming Language Theory (M2–M8)",
        (
            "m2-1", "m2-2", "m2-3", "m2-4",
            "m3-1", "m3-2", "m3-3", "m3-4", "m3-5", "m3-6",
            "m4-1", "m4-2", "m4-3", "m4-4", "m4-5",
            "m5-1", "m5-2", "m5-3", "m5-4", "m5-5", "m5-6",
            "m6-1", "m6-2", "m6-3",
            "m7-1", "m7-2", "m7-3",
            "m8-1", "m8-2",
        ),
    ),
    (
        "part3",
        "Part III · 심화 연구 트랙 (TB-1–TB-6)",
        "Part III · Advanced Semantics & Verified Compiler Track (TB-1–TB-6)",
        ("tb-1", "tb-2", "tb-3", "tb-4", "tb-5", "tb-6"),
    ),
)

ALL_CHAPTER_IDS = tuple(cid for _, _, _, members in PART_SPEC for cid in members)

CSS = """
@font-face {
  font-family: Pretendard;
  src: url('/static/fonts/PretendardVariable.woff2') format('woff2');
  font-weight: 100 900;
}
@font-face {
  font-family: JuliaMono;
  src: url('/static/fonts/JuliaMono-Regular.woff2') format('woff2');
}
:root { color-scheme: light; }
@page {
  size: A4; margin: 18mm 21mm 19mm;
  @bottom-left { content: 'The Mathematics of Reading Programs'; font: 8pt Pretendard, "Noto Sans CJK KR", sans-serif; color: #475569; }
  @bottom-right { content: counter(page); font: 9pt Pretendard, "Noto Sans CJK KR", sans-serif; color: #253650; }
}
html, body {
  padding: 0 !important; margin: 0 !important; height: auto !important;
  display: block !important; position: static !important; overflow: visible !important;
  min-width: 0 !important; background: white !important;
}
body {
  width: 168mm !important; max-width: 168mm !important; color: #18202b;
  font: 10.8pt/1.52 Georgia, 'Noto Serif', 'Liberation Serif', 'Noto Serif CJK KR', serif !important;
}
.print-chapter, .print-front {
  margin: 0; padding: 0; width: 100%; max-width: none; display: block; position: static;
}
.print-chapter + .print-chapter, .print-front + .print-chapter, .print-front + .print-front {
  break-before: page;
}
.print-chapter section { margin: 0; padding: 0; max-width: none; }
.print-chapter p, .print-front p {
  font: inherit; margin: 0 0 8pt; orphans: 3; widows: 3; text-indent: 0 !important; color: inherit;
}
.print-chapter h1, .print-chapter h2, .print-chapter h3, .print-front h1, .print-front h2 {
  display: block; font-family: Pretendard, 'Noto Sans CJK KR', sans-serif; text-wrap: balance;
  break-after: avoid-page; color: #142c3d; line-height: 1.18; border: 0; padding: 0; margin: 15pt 0 7pt;
}
.print-chapter h1, .print-front h1 { font-size: 24pt; margin: 0 0 12pt; }
.print-chapter h2, .print-front h2 { font-size: 16pt; }
.print-chapter h3 { font-size: 12.5pt; }
.print-chapter .chapter-no, .print-front .chapter-no {
  font: 700 10pt/1.1 Pretendard, "Noto Sans CJK KR", sans-serif; color: #20554a; margin: 0 0 7pt;
  break-after: avoid-page;
}
.print-chapter pre, .print-chapter pre code {
  white-space: pre-wrap !important; overflow-wrap: anywhere !important;
  tab-size: 2; max-width: 100% !important; height: auto !important; overflow: visible !important;
}
.print-chapter pre {
  display: block; box-sizing: border-box; background: #f1f4f6 !important;
  padding: 6pt 8pt !important; margin: 5pt 0 9pt !important; border: 0 !important;
  box-decoration-break: clone; border-left: 2pt solid #8596a0 !important;
}
.print-chapter code:not(.math), .print-chapter pre {
  font-family: JuliaMono, 'DejaVu Sans Mono', 'Noto Sans CJK KR', monospace !important;
  font-size: 8.6pt; line-height: 1.44; overflow-wrap: anywhere;
}
.print-chapter .display-math, .print-chapter .af-math {
  display: block; width: 100%; overflow: visible !important;
  margin: 8pt 0; text-align: center; break-inside: avoid-page;
}
.print-chapter math { font-size: 1.03em; }
.print-chapter ul, .print-chapter ol { padding-left: 22pt; margin: 4pt 0 8pt; }
.print-chapter li { margin: 0 0 3pt; }
.print-chapter table { border-collapse: collapse; width: 100%; font-size: .93em; }
.print-chapter table td, .print-chapter table th { padding: 3pt 5pt; vertical-align: top; border-bottom: .4pt solid #cbd5e1; }
.print-chapter tr, .print-chapter figure, .print-chapter h1, .print-chapter h2 { break-inside: avoid; }
.print-chapter a, .print-front a { color: #27475a; text-decoration: underline; text-decoration-thickness: .4pt; overflow-wrap: anywhere; }
.print-front .contents { list-style: none; margin: 10pt 0 0; padding: 0; }
.print-front .contents li { break-inside: avoid; margin: 0; padding: 3pt 0; border-bottom: .4pt solid #d3dadc; }
.print-front .contents a { display: flex; gap: 9pt; text-decoration: none; color: inherit; }
.print-front .contents .folio { margin-left: auto; flex: 0 0 5ch; text-align: right; font-variant-numeric: tabular-nums; color: #466373; }
.print-contents h2 { break-after: avoid-page; }
.print-chapter img, .print-chapter svg, .print-front img, .print-front svg { max-width: 100% !important; }
.print-section-destination { position: absolute; display: inline-block; width: 1px; height: 1px; }
"""

EXTRACT = r"""
({key, label, cover}) => {
  const original = document.querySelector(cover ? 'main .titlepage, main' : 'main .content-wrapper, main section, main');
  if (!original) throw Error('Missing printable body: ' + location.pathname);
  const article = document.createElement(cover ? 'section' : 'article');
  article.className = cover ? 'print-front' : 'print-chapter';
  article.id = 'print-' + key;
  article.append(original.cloneNode(true));
  article.querySelectorAll(
    '.study,.lean-lab,.lean-env-banner,.permalink-widget,.passage-picker,.split-toc,.section-toc,' +
    '.course-toc,.reader-notes,.reader-tools,.reader-resume,.term-popover,.edition-switch,' +
    '.workbook-actions,.pl-trace,.study-progress-checks,[data-kind="progress"],nav,input,textarea,button,script,footer.license-notice'
  ).forEach(el => el.remove());
  for (const details of article.querySelectorAll('details')) details.open = true;

  const heading = article.querySelector('h1');
  if (!heading) throw Error('Missing printable heading: ' + location.pathname);
  if (label) {
    const number = document.createElement('p');
    number.className = 'chapter-no';
    number.textContent = label;
    heading.before(number);
  }

  const ids = Object.create(null);
  for (const [index, el] of Array.from(article.querySelectorAll('[id]')).entries()) {
    const originalId = el.id;
    el.id = article.id + '-id-' + index;
    ids[originalId] ??= el.id;
  }
  const idReferences = new Set([
    'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-details', 'aria-owns',
    'aria-activedescendant', 'aria-errormessage', 'for', 'headers', 'list'
  ]);
  const rebase = value => new URL(value, document.baseURI).href;
  const svgRefs = value => value.replace(
    /url\(\s*['"]?#([^)'"]+)['"]?\s*\)/g,
    (match, id) => ids[id] ? 'url(#' + ids[id] + ')' : match
  );
  for (const el of article.querySelectorAll('*')) {
    for (const attr of el.attributes) {
      if (idReferences.has(attr.name)) {
        attr.value = attr.value.split(/\s+/).map(id => ids[id] || id).join(' ');
      } else if (['href', 'xlink:href'].includes(attr.name) && el.localName !== 'a') {
        const value = attr.value;
        attr.value = value.startsWith('#') ? '#' + (ids[value.slice(1)] || value.slice(1)) : rebase(value);
      } else if (['src', 'poster'].includes(attr.name)) {
        attr.value = rebase(attr.value);
      } else if (attr.name !== 'href') {
        attr.value = svgRefs(attr.value);
      }
    }
  }
  for (const style of article.querySelectorAll('svg style')) style.textContent = svgRefs(style.textContent);

  const links = Array.from(article.querySelectorAll('a[href]'), a => {
    const href = a.getAttribute('href');
    return href.startsWith('#') ? new URL(href, location.href).href : rebase(href);
  });
  const sections = Array.from(article.querySelectorAll('h2'), (section, index) => {
    section.id ||= article.id + '-section-' + index;
    const title = section.textContent.trim();
    const link = document.createElement('a');
    link.href = '#' + section.id;
    link.className = 'print-section-destination';
    link.setAttribute('aria-hidden', 'true');
    link.tabIndex = -1;
    section.append(link);
    return [title, section.id];
  });
  return {
    title: heading.textContent.trim(),
    markup: article.outerHTML,
    ids,
    links,
    sections,
    styles: Array.from(document.querySelectorAll('link[rel=stylesheet]'), el => el.href)
  };
}
"""

FIT = """
async () => {
  await document.fonts.ready;
  for (const math of document.querySelectorAll('.display-math > .katex, .display-math > math, .af-math > .katex, .af-math > math')) {
    const container = math.closest('.display-math, .af-math');
    if (!container) continue;
    const width = math.getBoundingClientRect().width;
    if (width > 0) {
      const ratio = container.clientWidth / width;
      if (ratio < .99) math.style.fontSize = (ratio * .97) + 'em';
    }
  }
  await document.fonts.ready;
  for (const svg of document.querySelectorAll('.print-chapter svg')) {
    const bounds = svg.getBoundingClientRect();
    const host = svg.closest('article');
    if (host && (bounds.height <= 0 || bounds.width > host.clientWidth + 2)) {
      throw Error('Invalid print SVG size in ' + host.id);
    }
  }
}
"""


@dataclass(frozen=True)
class Source:
    path: str
    key: str
    label: str = ""

    @property
    def anchor(self) -> str:
        return f"print-{self.key}"


@dataclass(frozen=True)
class Article:
    source: Source
    title: str
    markup: str
    ids: dict[str, str]
    links: list[str]
    sections: list[tuple[str, str]]
    styles: list[str]


def publication_groups(volume: str, ko: bool, smoke: str | None = None) -> list[tuple[str, list[Source]]]:
    prefix = "/ko/" if ko else "/"
    groups: list[tuple[str, list[Source]]] = []

    if volume == "full" and smoke is None:
        groups.append(
            (
                "안내와 첫 수업" if ko else "Guide & First Lesson",
                [
                    Source(f"{prefix}guide/index.html", "guide", "GUIDE"),
                    Source(f"{prefix}first-lesson/index.html", "first-lesson", "LESSON 0"),
                ],
            )
        )

    for vol_id, ko_heading, en_heading, members in PART_SPEC:
        if smoke is not None and smoke not in members:
            continue
        if smoke is None and volume not in ("full", vol_id):
            continue
        selected = (smoke,) if smoke is not None else members
        sources = [
            Source(f"{prefix}chapter-{cid}/index.html", f"chapter-{cid}", cid.upper())
            for cid in selected
        ]
        groups.append((ko_heading if ko else en_heading, sources))

    if volume == "full" and smoke is None:
        refs = [Source(f"{prefix}glossary/index.html", "glossary", "GLOSSARY")]
        if ko:
            refs.append(Source("/ko/sources/index.html", "sources", "SOURCES"))
        groups.append(("용어집과 출처" if ko else "Glossary & References", refs))

    return groups


def canonical_path(path: str) -> str:
    if path.endswith("/index.html"):
        return path
    return path.rstrip("/") + "/index.html"


def print_link(href: str, base: str, articles: dict[str, Article]) -> str:
    url = urlsplit(href)
    path = url.path
    public = urlsplit(PUBLIC_SITE)
    if (url.scheme, url.netloc) == (public.scheme, public.netloc):
        if path != public.path and not path.startswith(public.path + "/"):
            return href
        path = path.removeprefix(public.path) or "/"
    elif (url.scheme, url.netloc) != ("http", urlsplit(base).netloc):
        return href
    fragment = unquote(url.fragment)
    target = articles.get(canonical_path(path))
    if target is not None and not url.query and (not fragment or fragment in target.ids):
        return "#" + (target.ids[fragment] if fragment else target.source.anchor)
    return PUBLIC_SITE + path + (f"?{url.query}" if url.query else "") + (f"#{url.fragment}" if url.fragment else "")


def contents(groups: list[tuple[str, list[Article]]], folios: dict[str, int], ko: bool) -> str:
    blocks = [f'<section class="print-front print-contents"><h1>{"차례" if ko else "Contents"}</h1>']
    for heading, articles in groups:
        blocks.append(f"<h2>{escape(heading)}</h2><ol class=\"contents\">")
        for article in articles:
            anchor = article.source.anchor
            folio = folios.get(anchor, "0000")
            badge = f"{article.source.label} · " if article.source.label else ""
            blocks.append(
                f'<li><a href="#{anchor}">{escape(badge + article.title)}'
                f'<span class="folio">{folio}</span></a></li>'
            )
        blocks.append("</ol>")
    return "".join(blocks) + "</section>"


def destination(reader, anchor: str):
    item = reader.named_destinations.get("/" + anchor)
    if item is None:
        raise ValueError(f"Missing PDF destination {anchor}")
    return item


def page_numbers(reader, groups: list[tuple[str, list[Article]]]) -> dict[str, int]:
    return {
        article.source.anchor: reader.get_destination_page_number(destination(reader, article.source.anchor)) + 1
        for _, articles in groups
        for article in articles
    }


def add_outline(writer, reader, groups: list[tuple[str, list[Article]]]) -> None:
    from pypdf.generic import Fit

    def bookmark(title: str, anchor: str, parent=None):
        item = destination(reader, anchor)
        return writer.add_outline_item(
            title=title,
            page_number=reader.get_destination_page_number(item),
            parent=parent,
            fit=Fit.xyz(left=item.left, top=item.top, zoom=0),
        )

    for group_title, articles in groups:
        part = bookmark(group_title, articles[0].source.anchor)
        for article in articles:
            chapter = bookmark(article.title, article.source.anchor, part)
            for sec_title, sec_anchor in article.sections:
                bookmark(sec_title, sec_anchor, chapter)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


@contextmanager
def serve(site: Path):
    handler = partial(QuietHandler, directory=str(site))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()


def load_article(page, base: str, source: Source, cover: bool = False) -> Article:
    response = page.goto(base + source.path, wait_until="load")
    if response is None or not response.ok:
        raise ValueError(f"Missing rendered site page: {response.url if response else source.path}")
    result = page.evaluate(EXTRACT, {"key": source.key, "label": source.label, "cover": cover})
    if page.locator("main .math-fallback, main .katex-error").count():
        errors = page.locator("main .math-fallback, main .katex-error").all_text_contents()
        raise ValueError(f"Unrendered math in {source.path}: {errors[:3]}")
    return Article(source, **result)


def pdf_reader(page):
    from pypdf import PdfReader

    return PdfReader(BytesIO(page.pdf(prefer_css_page_size=True, print_background=True, tagged=False)))


def render_volume(
    page,
    base: str,
    groups: list[tuple[str, list[Article]]],
    cover: Article | None,
    ko: bool,
    title: str,
    path: Path,
) -> int:
    from pypdf import PdfWriter

    chapters = [article for _, group in groups for article in group]
    articles = [cover, *chapters] if cover else chapters
    by_path = {article.source.path: article for article in articles}
    styles = dict.fromkeys(url for article in articles for url in article.styles)
    head = "".join(f'<link rel="stylesheet" href="{escape(url)}">' for url in styles)
    head += f"<style>{CSS}</style>"
    if ko:
        head += '<style>@page {@bottom-left {content:"프로그램을 읽는 수학"}}</style>'
    lang = "ko" if ko else "en"
    front = cover.markup if cover else ""
    body = front + contents(groups, {}, ko) + "".join(article.markup for article in chapters)
    page.set_content(
        f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8">'
        f"<title>{escape(title)}</title>{head}</head><body>{body}</body></html>",
        wait_until="load",
    )
    page.evaluate(
        """
      (links) => {
        const articles = document.querySelectorAll('body > .print-chapter, body > .print-front:not(.print-contents)');
        articles.forEach((article, index) => {
          const anchors = Array.from(article.querySelectorAll('a[href]'))
            .filter(a => !a.classList.contains('print-section-destination'));
          anchors.forEach((link, i) => link.setAttribute('href', links[index][i]));
        });
      }
    """,
        [[print_link(href, base, by_path) for href in article.links] for article in articles],
    )
    page.evaluate(FIT)

    draft = pdf_reader(page)
    folios = page_numbers(draft, groups)
    page.locator(".print-contents .folio").evaluate_all(
        "(items, folios) => items.forEach((item, i) => item.textContent = folios[i])",
        list(folios.values()),
    )
    reader = pdf_reader(page)
    if page_numbers(reader, groups) != folios or len(reader.pages) != len(draft.pages):
        raise ValueError("Final contents numbers changed the measured pagination")
    writer = PdfWriter(clone_from=reader)
    writer.add_metadata({"/Title": title})
    add_outline(writer, reader, groups)
    writer.write(path)
    print(f"{path.name}: {len(reader.pages)} pages; MathML errors: 0", flush=True)
    return len(reader.pages)


def generate(
    site: Path,
    output: Path,
    chrome: str | None,
    editions: tuple[str, ...],
    volumes: tuple[str, ...],
    smoke: str | None,
) -> None:
    from playwright.sync_api import sync_playwright

    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output, prefix=".print-") as temp, serve(site) as base, sync_playwright() as api:
        staging = Path(temp)
        browser = api.chromium.launch(executable_path=chrome, args=["--disable-dev-shm-usage"])
        page = browser.new_page(
            viewport={"width": 800, "height": 1100},
            color_scheme="light",
            service_workers="block",
        )
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base + "/") else route.abort())
        page.emulate_media(media="print")
        files: dict[str, dict] = {}
        for edition in editions:
            ko = edition == "ko"
            title = "프로그램을 읽는 수학" if ko else "The Mathematics of Reading Programs"
            loaded: dict[Source, Article] = {}
            cover = None
            if "full" in volumes and smoke is None:
                home = Source("/ko/index.html" if ko else "/index.html", "home")
                cover = load_article(page, base, home, cover=True)
            for volume in volumes:
                groups: list[tuple[str, list[Article]]] = []
                for heading, sources in publication_groups(volume, ko, smoke):
                    chapters: list[Article] = []
                    for src in sources:
                        if src not in loaded:
                            loaded[src] = load_article(page, base, src)
                        chapters.append(loaded[src])
                    groups.append((heading, chapters))
                if smoke is not None:
                    filename = f"deep-chapter-{smoke}-{edition}.pdf"
                elif volume == "full":
                    filename = f"deep-book-{edition}.pdf"
                else:
                    filename = f"deep-book-{volume}-{edition}.pdf"
                out_path = staging / filename
                pages = render_volume(page, base, groups, cover if volume == "full" else None, ko, title, out_path)
                files[out_path.name] = {
                    "pages": pages,
                    "bytes": out_path.stat().st_size,
                    "sha256": sha256(out_path.read_bytes()).hexdigest(),
                }
        if smoke is None:
            source_commit = json.loads((site / "release.json").read_text(encoding="utf-8"))["source_commit"]
            manifest = {"source_commit": source_commit, "files": files}
            (staging / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        for item in sorted(staging.iterdir(), key=lambda p: p.name == "manifest.json"):
            item.replace(output / item.name)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path, default=HERE / "site/html-multi", nargs="?")
    parser.add_argument("--output", type=Path, help="Output directory (default: SITE/print)")
    parser.add_argument("--chrome", default=os.environ.get("CHROME_BIN"))
    parser.add_argument("--edition", choices=("en", "ko", "both"), default="both")
    parser.add_argument("--part", choices=(*VOLUMES, "all"), default="full")
    parser.add_argument("--smoke-chapter", choices=ALL_CHAPTER_IDS, metavar="CHAPTER_ID")
    args = parser.parse_args()
    editions = ("en", "ko") if args.edition == "both" else (args.edition,)
    volumes = VOLUMES if args.part == "all" else (args.part,)
    if args.smoke_chapter is not None:
        volumes = ("full",)
    generate(
        args.site.resolve(),
        (args.output or args.site / "print").resolve(),
        args.chrome,
        editions,
        volumes,
        args.smoke_chapter,
    )


if __name__ == "__main__":
    main()
