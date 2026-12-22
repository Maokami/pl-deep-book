"""Generate both editions and prepare a GitHub Pages project-site artifact."""
import json
import re
import shutil
import subprocess
from html import escape, unescape
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlencode

from polish import add_reader_actions, polish_page
from lean_playground import playground_config

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
FRAGMENTS = HERE / ".fragments"
REPO = "https://github.com/Maokami/pl-deep-book"
LABS = ["Twice", "Index", "Bag", "ScopeLab", "OwnershipLab", "FinalLab"]


def practice(site, edition, path, english, revision, editor, project):
    if not editor:
        return ""
    if path.startswith(("chapter-", "workbook-")):
        identifier = path.split("-", 1)[1]
        module = identifier.upper().replace("-", "" if identifier.startswith("tb") else "_")
        paths = [f"PLDeep/{'Workbook/' if path.startswith('workbook-') else ''}{module}.lean"]
    elif path == "first-lesson":
        paths = ["PLDeep/Labs/Twice.lean"]
    elif path == "labs":
        paths = [f"PLDeep/Labs/{name}.lean" for name in LABS]
    else:
        return ""
    output = edition / "workbooks"
    output.mkdir(exist_ok=True)
    blocks = []
    for filename in paths:
        source = ROOT / "lean" / filename
        published = site / "lean" / filename
        published.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, published)
        exercise = source.stem
        descriptor = f"{path}-{exercise}.json"
        prefix = "../" if english else "../../"
        data = {"book": "pl-deep-book", "edition": "en" if english else "ko",
                "chapter": path, "exercise": exercise, "revision": revision,
                "starter": prefix + "lean/" + filename, "editor": editor, "project": project}
        (output / descriptor).write_text(json.dumps(data) + "\n")
        heading = f"Lean · {exercise}"
        download = "Download Lean file" if english else "Lean 파일 내려받기"
        codespace = "Open Codespaces" if english else "Codespaces에서 열기"
        blocks.append(f'<section class="lean-lab" data-workbook-descriptor="../workbooks/{descriptor}">'
                      f'<h3>{heading}</h3><div class="workbook-launch">'
                      f'<a download href="{prefix[3:]}lean/{filename}">{download}</a> '
                      f'<a href="https://github.com/codespaces/new?repo=Maokami/pl-deep-book">{codespace}</a>'
                      '</div></section>')
    return "".join(blocks)


def run(*args, cwd=HERE):
    subprocess.run(args, cwd=cwd, check=True)


def add_reader_tools(html, path, english, korean_only, previous, following):
    alternate = ("ko/" if english else "../") + (path + "/" if path else "")
    lang = "한국어" if english else "English"
    position = "Chapter navigation" if english else "장 이동"
    theme = "Theme" if english else "화면 밝기"
    search = "Search the book" if english else "교재 검색"
    nav = [f'<button type="button" id="deep-theme">{theme}</button>']
    edition_switch = ""
    if english or not korean_only:
        link = f'<a hreflang="{"ko" if english else "en"}" href="{alternate}">{lang}</a>'
        current = f'<span aria-current="true">{"English" if english else "한국어"}</span>'
        choices = current + link if english else link + current
        edition_switch = f'<nav class="edition-switch" aria-label="{"Reading language" if english else "교재 언어"}">{choices}</nav>'
    if path.startswith("chapter-"):
        chapter = path.removeprefix("chapter-").upper()
        nav.append(f'<a href="{path}/#textbook-feedback">{"Question" if english else "질문"}</a>')
        discussions = urlencode({"discussions_q": f'"{chapter}"'})
        corrections = urlencode({"q": f'is:issue label:"textbook feedback" "[{chapter}]"'})
        nav.append(f'<a href="{REPO}/discussions?{escape(discussions)}">{"Discussion" if english else "토론"}</a>')
        nav.append(f'<a href="{REPO}/issues?{escape(corrections)}">{"Reader feedback" if english else "독자 의견"}</a>')
    controls = f'<nav class="deep-controls" aria-label="{position}">{" ".join(nav)}</nav>'
    form = (f'<form class="korean-search deep-search" role="search"><input id="deep-search" type="search" '
            f'aria-label="{search}" placeholder="{search}" data-index="search-book.json" autocomplete="off">'
            f'<button type="submit">{"Search" if english else "검색"}</button>'
            '<ol id="deep-search-results" aria-live="polite"></ol></form>')
    html = html.replace("</header>", form + "</header>", 1)
    html = re.sub(r'(<main>.*?<h1[^>]*>.*?</h1>)',
                  lambda match: match[0] + '<div class="deep-reader-row">' + edition_switch + controls + '</div>',
                  html, count=1, flags=re.S)
    if not english:
        html = html.replace(">Table of Contents<", ">차례<")
    edges = [(previous, "Previous" if english else "이전 장"),
             (following, "Next" if english else "다음 장")]
    links = " ".join(f'<a href="{target}/">{label}</a>' for target, label in edges if target)
    if links:
        html = html.replace("</main>", f'<nav class="deep-controls" aria-label="{position}">{links}</nav></main>', 1)
    return html


def build():
    run("node", "scripts/render-verso.mjs", cwd=ROOT)
    run("lake", "build", "+DeepBook", "+DeepBookEn")
    data = json.loads((FRAGMENTS / "pages.json").read_text())
    paths = data["paths"]
    korean_resources = set(data["koreanOnly"])
    editor, project = playground_config(HERE / "lean-playground.json")
    chapters = [path for path in paths if path.startswith("chapter-")]
    source = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True,
                            capture_output=True)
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
        for source in data["lean"]:
            output = site / source
            output.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / source, output)
        for english in (True, False):
            edition = site if english else site / "ko"
            # Mathematics is emitted as native MathML by the manuscript renderer.
            shutil.rmtree(edition / "-verso-data/katex", ignore_errors=True)
            namespace = "DeepBookEn" if english else "DeepBook"
            index = []
            for path in ["", *paths]:
                folder = edition / path
                file = folder / "index.html"
                html = file.read_text()
                if path:
                    body = (FRAGMENTS / f"{namespace}-{path}.html").read_text()
                    body = body.replace("<table>", '<table class="tabular">')
                    body = re.sub(r'<details( open)?>', lambda match:
                                  '<details class="reading-detail"' + (match[1] or "") + '>', body)
                    if path in chapters:
                        body = re.sub(r'(<h2 id="(?:이-장에서-할-일|what-you-will-do-in-this-chapter)">.*?</h2>)'
                                      r'(.*?)(?=<h2\b)', r'<div class="chapter-guide">\1\2</div>', body,
                                      count=1, flags=re.S)
                        sections = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body, re.S)
                        links = "".join(f'<li><a href="{path}/#{anchor}">{label}</a></li>'
                                        for anchor, label in sections)
                        if links:
                            nav = f'<nav class="course-toc deep-section-nav"><ul>{links}</ul></nav>'
                            html = html.replace('<div class="split-toc book">', nav + '<div class="split-toc book">', 1)
                    body += practice(site, edition, path, english, revision, editor, project)
                    fragment = f'<div id="{path}">{body}</div>'
                    html, replaced = re.subn(r"<p>\s*DEEPBOOKFRAGMENT\s*</p>", lambda _: fragment, html)
                    if replaced != 1:
                        raise ValueError(f"Expected one content slot in {path}; found {replaced}")
                    title = re.search(r"<title>(.*?)</title>", html, re.S)[1]
                    supplemental_prefix = "ko/" if english and path in korean_resources else ""
                    index.append({"path": supplemental_prefix + path + "/", "title": unescape(title).strip(),
                                  "text": unescape(re.sub(r"<[^>]*>", " ", body))})
                previous = following = None
                if path in chapters:
                    pos = chapters.index(path)
                    previous = chapters[pos - 1] if pos else None
                    following = chapters[pos + 1] if pos + 1 < len(chapters) else None
                    anchors = sorted(set(re.findall(r'\bid="([^"]+)"', body)) | {path})
                    (folder / "reader-location.json").write_text(json.dumps(
                        {"revision": revision, "anchors": anchors}, ensure_ascii=False) + "\n")
                html = re.sub(r'<html(?: lang="[^"]+")?>',
                              '<html lang="' + ("en" if english else "ko") + '">', html, count=1)
                html = html.replace(', minimum-scale=1, maximum-scale=1', '')
                html = html.replace("https://cdn.jsdelivr.net/npm/marked@11.1.1/marked.min.js",
                                    "static/marked.min.js")
                html = re.sub(r'<script[^>]*src="-verso-search/(?:elasticlunr.min|fuzzysort.min|searchIndex|'
                              r'search-config|search-init)\.js"[^>]*>\s*</script>', "", html)
                html = re.sub(r'<script[^>]*src="-verso-data/katex/[^"]+"[^>]*>\s*</script>', "", html)
                html = re.sub(r'<link[^>]*href="-verso-data/katex/[^"]+"[^>]*>', "", html)
                if 'data-workbook-descriptor=' in html:
                    html = html.replace("</head>", '<link rel="stylesheet" href="static/workbook-views.css">'
                                        '<script type="module" src="static/workbook-views.mjs"></script></head>', 1)
                html = html.replace("</head>", f'<meta name="book-source-commit" content="{revision}"></head>', 1)
                html = add_reader_tools(html, path, english, path in korean_resources, previous, following)
                if path in chapters:
                    site_url = "https://maokami.github.io/pl-deep-book/"
                    chapter_url = site_url + ("" if english else "ko/") + path + "/"
                    html = add_reader_actions(html, session=path.removeprefix("chapter-").upper(),
                                              revision=revision, chapter_url=chapter_url,
                                              language="en" if english else "ko")
                label = "Third-party notices" if english else "제3자 라이선스 고지"
                types = "Text: CC BY 4.0 · Code: Apache-2.0" if english else "글 CC BY 4.0 · 코드 Apache-2.0"
                details = "License details" if english else "라이선스 안내"
                footer = (f'<footer class="license-notice"><p>{types} · '
                          f'<a href="static/THIRD-PARTY-NOTICES.txt">{label}</a> · '
                          f'<a href="{REPO}/blob/main/README.md#라이선스">{details}</a></p></footer>')
                html = html.replace("</main>", footer + "</main>", 1)
                if english:
                    html = re.sub(r'href="([\w-]+)/', lambda match:
                                  f'href="ko/{match[1]}/' if match[1] in korean_resources
                                  else match[0], html)
                file.write_text(polish_page(html, is_chapter=path in chapters))
            (edition / "search-book.json").write_text(json.dumps(index, ensure_ascii=False))
            for special in ("find", "search"):
                file = edition / special / "index.html"
                if file.exists():
                    html = file.read_text()
                    html = re.sub(r'<script[^>]*src="-verso-data/katex/[^"]+"[^>]*>\s*</script>', "", html)
                    html = re.sub(r'<link[^>]*href="-verso-data/katex/[^"]+"[^>]*>', "", html)
                    file.write_text(html)
        (site / "release.json").write_text(json.dumps({"source_commit": revision}) + "\n")
        destination = HERE / "site/html-multi"
        if destination.exists():
            destination.rename(stage / "previous")
        site.rename(destination)


if __name__ == "__main__":
    build()
