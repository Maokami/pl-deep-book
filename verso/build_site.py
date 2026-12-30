"""Generate both editions (EN at /, KO at /ko/), static Lean 4 viewer (/lean/),
bilingual glossary popovers, command/xref indexes, and full TypeScript reader UX."""
import json
import re
import shutil
import subprocess
from html import escape, unescape
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote

from deep_enhancements import (
    annotate_terms_across_site,
    assign_passage_ids,
    build_reader_indexes,
    build_study_feedback_panel,
    inject_open_notes,
    reader_intake_config,
)
from deep_lean_sources import build_all_lean_pages, cid_to_mod
from lean_playground import playground_config
from polish import polish_page

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
FRAGMENTS = HERE / ".fragments"
REPO = "https://github.com/Maokami/pl-deep-book"
CODESPACES_URL = "https://codespaces.new/Maokami/pl-deep-book?quickstart=1"
LIVE_LEAN_URL = "https://live.lean-lang.org/"
LABS = ["Twice", "Index", "Bag", "ScopeLab", "OwnershipLab", "FinalLab"]


def practice(site: Path, edition: Path, path: str, english: bool, revision: str, editor: str | None, project: str) -> str:
    if path.startswith(("chapter-", "workbook-")):
        identifier = path.split("-", 1)[1]
        module = cid_to_mod(identifier)
        sub = "Workbook/" if path.startswith("workbook-") else ""
        paths = [f"PLDeep/{sub}{module}.lean"]
    elif path == "first-lesson":
        paths = ["PLDeep/Labs/Twice.lean"]
    elif path == "labs":
        paths = [f"PLDeep/Labs/{name}.lean" for name in LABS]
    else:
        return ""

    output = edition / "workbooks"
    output.mkdir(exist_ok=True)
    blocks: list[str] = []
    for filename in paths:
        source = ROOT / "lean" / filename
        source_code = source.read_text(encoding="utf-8")
        exercise = source.stem
        prefix = "../" if english else "../../"
        rel_root = "" if english else "../"
        html_viewer = f"{rel_root}lean/{Path(filename).with_suffix('.html').as_posix()}"
        raw_download = f"{rel_root}lean/{filename}"
        live_url = f"{LIVE_LEAN_URL}#code={quote(source_code, safe='')}"

        view_label = "View Lean source" if english else "Lean 소스 뷰어"
        download_label = "Download .lean" if english else "Lean 파일 내려받기"
        codespace_label = "GitHub Codespaces ↗" if english else "Codespaces에서 열기 ↗"
        live_label = "Lean 4 Web ↗" if english else "Lean 4 Web에서 실행 ↗"
        goal = (
            f"Inspect machine-checked proofs in <code>PLDeep.{exercise}</code> or run and modify them in your editor."
            if english
            else f"기계 검증된 <code>PLDeep.{exercise}</code> 모듈을 열람하거나 브라우저·편집기에서 직접 수정해 실행합니다."
        )

        descriptor_attr = ""
        if editor:
            descriptor = f"{path}-{exercise}.json"
            data = {
                "book": "pl-deep-book",
                "edition": "en" if english else "ko",
                "chapter": path,
                "exercise": exercise,
                "revision": revision,
                "starter": f"{prefix}lean/{filename}",
                "editor": editor,
                "project": project,
            }
            (output / descriptor).write_text(json.dumps(data) + "\n", encoding="utf-8")
            descriptor_attr = f' data-workbook-descriptor="../workbooks/{descriptor}"'

        blocks.append(
            f'<div class="lean-lab">'
            f"<div{descriptor_attr}>"
            f'<div class="workbook-intro"><div><h3>Lean 4 · {escape(exercise)}</h3><p>{goal}</p></div>'
            f'<div class="workbook-launch">'
            f'<a href="{escape(html_viewer, quote=True)}">{view_label}</a> '
            f'<a download href="{escape(raw_download, quote=True)}">{download_label}</a> '
            f'<a href="{escape(CODESPACES_URL, quote=True)}" target="_blank" rel="noopener noreferrer">{codespace_label}</a> '
            f'<a href="{escape(live_url, quote=True)}" target="_blank" rel="noopener noreferrer">{live_label}</a>'
            f"</div></div></div></div>"
        )
    return "".join(blocks)


def run(*args: str, cwd: Path = HERE) -> None:
    subprocess.run(args, cwd=cwd, check=True)


def add_reader_chrome(
    html: str,
    path: str,
    english: bool,
    korean_only: bool,
    previous: str | None,
    following: str | None,
    titles_map: dict[str, str],
) -> str:
    alternate = ("ko/" if english else "../") + (f"{path}/" if path else "")
    lang_label = "한국어" if english else "English"
    search_label = "Search the book" if english else "교재 검색"
    lean_href = "lean/index.html" if english else "../lean/index.html"

    edition_switch = ""
    if english or not korean_only:
        link = f'<a class="edition-link" hreflang="{"ko" if english else "en"}" href="{alternate}">{lang_label}</a>'
        current = f'<span aria-current="true">{"English" if english else "한국어"}</span>'
        choices = current + link if english else link + current
        edition_switch = (
            f'<nav class="edition-switch" aria-label="{"Reading language" if english else "교재 언어"}">'
            f"{choices}</nav>"
        )
    else:
        # Korean-only supplementary pages still carry an edition-switch container so ui-next.ts mounts tools!
        edition_switch = (
            '<nav class="edition-switch" aria-label="교재 언어">'
            f'<a class="edition-link" hreflang="en" href="../">English</a>'
            '<span aria-current="true">한국어</span></nav>'
        )

    form = (
        f'<form class="korean-search deep-search" role="search">'
        f'<input id="deep-search" type="search" aria-label="{search_label}" placeholder="{search_label}" '
        f'data-index="search-book.json" autocomplete="off">'
        f'<button type="submit">{"Search" if english else "검색"}</button>'
        f'<ol id="deep-search-results" aria-live="polite"></ol></form>'
    )
    html = html.replace("</header>", form + "</header>", 1)

    html = re.sub(
        r"<main\b([^>]*)>",
        lambda m: f'<main{m.group(1)} data-book-id="pl-deep-book" data-page-slug="{escape(path, quote=True)}">',
        html,
        count=1,
    )

    if path == "":
        lean_banner = (
            f'<aside class="lean-env-banner" aria-label="{"Lean 4 practice environment" if english else "Lean 4 실습 환경"}">'
            f"<p>{'<strong>Lean 4 environment:</strong> All 43 chapters, 43 solution modules, 43 workbooks, and 6 labs are machine-checked in Lean 4 with zero <code>sorry</code>.' if english else '<strong>Lean 4 실습 환경:</strong> 본편 43장, 연습 답안 43개, 별책 추가 연습 43개, 보충 실습 6종 전체가 <code>sorry</code> 없이 기계 검증되어 있습니다.'}</p>"
            f'<div class="lean-env-actions">'
            f'<a class="lean-action-btn" href="{lean_href}">{"Browse Lean 4 sources (137 files)" if english else "Lean 4 소스 전체 보기 (137개 모듈)"}</a>'
            f'<a class="lean-action-btn" href="{escape(CODESPACES_URL, quote=True)}" target="_blank" rel="noopener noreferrer">{"Open in GitHub Codespaces ↗" if english else "GitHub Codespaces에서 열기 ↗"}</a>'
            f'<a class="lean-action-btn lean-playground-btn" href="{escape(LIVE_LEAN_URL, quote=True)}" target="_blank" rel="noopener noreferrer">{"Open Lean 4 Web ↗" if english else "Lean 4 Web 열기 ↗"}</a>'
            f"</div></aside>"
        )
        html = re.sub(
            r"(<main\b[^>]*>.*?<h1[^>]*>.*?</h1>)",
            lambda m: m.group(0) + edition_switch + lean_banner,
            html,
            count=1,
            flags=re.S,
        )
    else:
        html = re.sub(
            r"(<main\b[^>]*>.*?<h1[^>]*>.*?</h1>)",
            lambda m: m.group(0) + edition_switch,
            html,
            count=1,
            flags=re.S,
        )

    if not english:
        html = html.replace(">Table of Contents<", ">차례<")

    edges = [
        ("prev", previous, "← Previous" if english else "← 이전 장"),
        ("next", following, "Next →" if english else "다음 장 →"),
    ]
    cards = []
    for rel, target, direction in edges:
        if not target:
            continue
        t_label = escape(titles_map.get(target, target))
        cards.append(
            f'<a class="local-button" rel="{rel}" href="{target}/">'
            f'<span class="pager-direction">{direction}</span>'
            f'<span class="where">{t_label}</span></a>'
        )
    if cards:
        nav_aria = "Reading navigation" if english else "장 이동"
        pager = f'<nav class="prev-next-buttons chapter-pager" aria-label="{nav_aria}">{"".join(cards)}</nav>'
        html = html.replace("</main>", pager + "</main>", 1)

    return html


def build() -> None:
    run("node", "ts/build.ts", "--check", cwd=ROOT)
    run("node", "scripts/render-verso.ts", cwd=ROOT)
    run("lake", "build", "+DeepBook", "+DeepBookEn")

    data = json.loads((FRAGMENTS / "pages.json").read_text(encoding="utf-8"))
    paths: list[str] = data["paths"]
    korean_resources: set[str] = set(data["koreanOnly"])
    editor, project = playground_config(HERE / "lean-playground.json")
    chapters = [path for path in paths if path.startswith("chapter-")]
    chapter_ids = [ch.removeprefix("chapter-") for ch in chapters]
    intake = reader_intake_config()

    source = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True, capture_output=True)
    revision = source.stdout.strip() if source.returncode == 0 else "uncommitted"

    (HERE / "site").mkdir(exist_ok=True)
    with TemporaryDirectory(dir=HERE / "site") as staging:
        stage = Path(staging)
        en_root = stage / "en"
        ko_root = stage / "ko"
        run("lake", "env", "lean", "--run", "MainEn.lean", "--output", str(en_root))
        run("lake", "env", "lean", "--run", "Main.lean", "--output", str(ko_root))
        site = en_root / "html-multi"
        (ko_root / "html-multi").rename(site / "ko")

        chapter_titles_en: dict[str, str] = {}
        chapter_titles_ko: dict[str, str] = {}
        page_titles: dict[bool, dict[str, str]] = {True: {}, False: {}}

        # First pass: collect clean titles for every page in both editions
        for english in (True, False):
            edition = site if english else site / "ko"
            for path in paths:
                raw_html = (edition / path / "index.html").read_text(encoding="utf-8")
                m = re.search(r"<title>(.*?)</title>", raw_html, re.S)
                clean_title = unescape(m.group(1)).strip() if m else path
                page_titles[english][path] = clean_title
                if path.startswith("chapter-"):
                    cid = path.removeprefix("chapter-")
                    if english:
                        chapter_titles_en[cid] = clean_title
                    else:
                        chapter_titles_ko[cid] = clean_title

        # Generate static HTML Lean 4 source viewer (/lean/index.html, /lean/PLDeep/*.html, /lean/*.html)
        lean_decls_by_url = build_all_lean_pages(
            site,
            chapter_titles_en,
            chapter_titles_ko,
            playground_url=editor,
            project=project or "PLDeep",
        )

        # Second pass: inject fragments, endmatter drawers, practice labs, passage IDs, feedback composer, and polish
        for english in (True, False):
            edition = site if english else site / "ko"
            shutil.rmtree(edition / "-verso-data/katex", ignore_errors=True)
            namespace = "DeepBookEn" if english else "DeepBook"
            index: list[dict[str, str]] = []

            for path in ["", *paths]:
                folder = edition / path
                file = folder / "index.html"
                html = file.read_text(encoding="utf-8")

                if path == "":
                    home_fragment = (FRAGMENTS / f"{namespace}-home.html").read_text(encoding="utf-8")
                    html = re.sub(r"<p>\s*DEEPBOOKHOMEFRAGMENT\s*</p>", lambda _: home_fragment, html, count=1)
                else:
                    body = (FRAGMENTS / f"{namespace}-{path}.html").read_text(encoding="utf-8")
                    body = body.replace("<table>", '<table class="tabular">')
                    body = re.sub(
                        r"<details( open)?>",
                        lambda m: '<details class="reading-detail"' + (m.group(1) or "") + ">",
                        body,
                    )
                    prac_html = practice(site, edition, path, english, revision, editor, project or "PLDeep")
                    if path in chapters:
                        if prac_html:
                            # Insert Lean practice inside the open Exercises drawer when present
                            if '<details class="chapter-appendix" data-kind="exercises" open>' in body:
                                ex_pos = body.index('<details class="chapter-appendix" data-kind="exercises" open>')
                                close_pos = body.find("</details></section>", ex_pos)
                                if close_pos != -1:
                                    body = body[:close_pos] + prac_html + body[close_pos:]
                                else:
                                    body += prac_html
                            else:
                                body += prac_html
                        sections = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body, re.S)
                        sec_links = "".join(
                            f'<li><a href="{path}/#{anchor}">{label}</a></li>' for anchor, label in sections
                        )
                        if sec_links:
                            nav = f'<nav class="course-toc deep-section-nav"><ul>{sec_links}</ul></nav>'
                            html = html.replace('<div class="split-toc book">', nav + '<div class="split-toc book">', 1)
                    else:
                        body += prac_html

                    fragment = f'<div id="{path}">{body}</div>'
                    html, replaced = re.subn(r"<p>\s*DEEPBOOKFRAGMENT\s*</p>", lambda _: fragment, html)
                    if replaced != 1:
                        raise ValueError(f"Expected one content slot in {path}; found {replaced}")

                    supplemental_prefix = "ko/" if english and path in korean_resources else ""
                    index.append(
                        {
                            "path": f"{supplemental_prefix}{path}/",
                            "title": page_titles[english][path],
                            "text": unescape(re.sub(r"<[^>]*>", " ", body)),
                        }
                    )

                previous = following = None
                if path in chapters:
                    pos = chapters.index(path)
                    previous = chapters[pos - 1] if pos else None
                    following = chapters[pos + 1] if pos + 1 < len(chapters) else None

                html = re.sub(
                    r'<html(?: lang="[^"]+")?>',
                    f'<html lang="{"en" if english else "ko"}">',
                    html,
                    count=1,
                )
                html = html.replace(", minimum-scale=1, maximum-scale=1", "")
                html = html.replace("https://cdn.jsdelivr.net/npm/marked@11.1.1/marked.min.js", "static/marked.min.js")
                html = re.sub(
                    r'<script[^>]*src="-verso-search/(?:elasticlunr.min|fuzzysort.min|searchIndex|search-config|search-init)\.js"[^>]*>\s*</script>',
                    "",
                    html,
                )
                html = re.sub(r'<script[^>]*src="-verso-data/katex/[^"]+"[^>]*>\s*</script>', "", html)
                html = re.sub(r'<link[^>]*href="-verso-data/katex/[^"]+"[^>]*>', "", html)
                if "data-workbook-descriptor=" in html:
                    html = html.replace(
                        "</head>",
                        '<link rel="stylesheet" href="static/workbook-views.css">'
                        '<script type="module" src="static/workbook-views.mjs"></script></head>',
                        1,
                    )
                if "lean-env-banner" in html or "lean-action-btn" in html:
                    html = html.replace(
                        "</head>",
                        '<link rel="stylesheet" href="static/lean-playground.css"></head>',
                        1,
                    )
                html = html.replace(
                    "</head>",
                    f'<meta name="book-source-commit" content="{revision}">'
                    "<script>document.documentElement.classList.add('js');</script></head>",
                    1,
                )

                html = polish_page(html, is_chapter=path in chapters)
                html = add_reader_chrome(
                    html,
                    path,
                    english,
                    path in korean_resources,
                    previous,
                    following,
                    page_titles[english],
                )
                if path:
                    html = assign_passage_ids(html, path)

                if path in chapters:
                    cid = path.removeprefix("chapter-")
                    html = inject_open_notes(html, cid, ko=not english)
                    study_panel = build_study_feedback_panel(
                        cid=cid,
                        title=page_titles[english][path],
                        revision=revision,
                        ko=not english,
                        intake=intake,
                    )
                    if '<nav class="prev-next-buttons chapter-pager"' in html:
                        p_idx = html.rindex('<nav class="prev-next-buttons chapter-pager"')
                        html = html[:p_idx] + study_panel + html[p_idx:]
                    else:
                        html = html.replace("</main>", study_panel + "</main>", 1)

                    main_region = html[html.index("<main") : html.index("</main>")]
                    anchors = sorted(set(re.findall(r'\bid="([^"]+)"', main_region)) | {path})
                    (folder / "reader-location.json").write_text(
                        json.dumps({"revision": revision, "anchors": anchors}, ensure_ascii=False) + "\n",
                        encoding="utf-8",
                    )

                label = "Third-party notices" if english else "제3자 라이선스 고지"
                types = "Text & figures: CC BY 4.0 · Code: Apache-2.0" if english else "본문·그림 CC BY 4.0 · 코드 Apache-2.0"
                details = "License details" if english else "라이선스 안내"
                footer = (
                    f'<footer class="license-notice"><p>{types} · '
                    f'<a href="static/THIRD-PARTY-NOTICES.txt">{label}</a> · '
                    f'<a href="{REPO}/blob/main/README.md#라이선스">{details}</a></p></footer>'
                )
                html = html.replace("</main>", footer + "</main>", 1)
                if english:
                    html = re.sub(
                        r'href="([\w-]+)/',
                        lambda m: f'href="ko/{m.group(1)}/' if m.group(1) in korean_resources else m.group(0),
                        html,
                    )
                file.write_text(html, encoding="utf-8")

            (edition / "search-book.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")
            for special in ("find", "search"):
                sp_file = edition / special / "index.html"
                if sp_file.exists():
                    sp_html = sp_file.read_text(encoding="utf-8")
                    sp_html = sp_html.replace(
                        "https://cdn.jsdelivr.net/npm/marked@11.1.1/marked.min.js",
                        "static/marked.min.js",
                    )
                    sp_html = re.sub(r'<script[^>]*src="-verso-data/katex/[^"]+"[^>]*>\s*</script>', "", sp_html)
                    sp_html = re.sub(r'<link[^>]*href="-verso-data/katex/[^"]+"[^>]*>', "", sp_html)
                    sp_file.write_text(sp_html, encoding="utf-8")

        # Third pass: annotate bilingual glossary terms and generate command-index.json + xref-index.json
        glossary_data = annotate_terms_across_site(site, chapter_ids)
        build_reader_indexes(site, paths, korean_resources, glossary_data, lean_decls_by_url)

        (site / "release.json").write_text(json.dumps({"source_commit": revision}) + "\n", encoding="utf-8")
        destination = HERE / "site/html-multi"
        if destination.exists():
            destination.rename(stage / "previous")
        site.rename(destination)


if __name__ == "__main__":
    build()
