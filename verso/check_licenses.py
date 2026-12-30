"""Require an inventory and notices for the assets shipped with both editions."""

from pathlib import Path
import re


SITE = Path(__file__).resolve().parent / "site/html-multi"
NOTICE = "static/THIRD-PARTY-NOTICES.txt"
KNOWN = {
    "root": {"book.css", "toc-resize.js", "verso-vars.css"},
    "static": {
        "THIRD-PARTY-NOTICES.txt",
        "command-index.json",
        "composer.css",
        "composer.js",
        "glossary-index.json",
        "lean-playground.css",
        "lean-playground.js",
        "marked-LICENSE.md",
        "marked.min.js",
        "reader.css",
        "reader.js",
        "study-math.js",
        "study.js",
        "term-popover.js",
        "textbook-ui.css",
        "ui-next.js",
        "workbook-drafts.mjs",
        "workbook-views.css",
        "workbook-views.mjs",
        "workbook.html",
        "xref-index.json",
    },
    "static/fonts": {
        "JuliaMono-LICENSE.txt",
        "JuliaMono-Regular.woff2",
        "Pretendard-LICENSE.txt",
        "PretendardVariable.woff2",
    },
    "-verso-search": {
        "README.txt",
        "domain-display.css",
        "domain-mappers.d.ts",
        "domain-mappers.js",
        "elasticlunr.min.js",
        "fuzzysort.d.ts",
        "fuzzysort.min.js",
        "jsconfig.json",
        "licenses.md",
        "search-box.css",
        "search-box.js",
        "search-config.js",
        "search-highlight.css",
        "search-highlight.js",
        "search-init.js",
        "search-page.css",
        "search-page.js",
        "unicode-input-component.min.js",
        "unicode-input.min.js",
    },
}
COPYRIGHT = {
    "marked": "MarkedJS",
    "elasticlunr": "Oliver Nightingale",
    "fuzzysort": "Stephen Kamenar",
    "w3c-combobox": "World Wide Web Consortium",
    "unicode-input": "Apache License, Version 2.0",
    "verso": "Lean FRO LLC",
    "apache": "END OF TERMS AND CONDITIONS",
    "juliamono": "Reserved Font Name JuliaMono",
    "pretendard": "Reserved Font Name Pretendard",
    "ofl": "SIL Open Font License",
}


def is_known(path: Path) -> bool:
    folder, name = path.parent.as_posix(), path.name
    if name in KNOWN.get("root" if folder == "." else folder, set()):
        return True
    if folder == "-verso-search":
        return re.fullmatch(r"searchIndex(?:_[\w.]+)?\.js", name) is not None
    if path.parts[0] == "lean":
        if name == "source.css":
            return len(path.parts) == 2
        return path.suffix in {".lean", ".html"}
    if path.parts[0] == "workbooks":
        return path.suffix == ".json"
    if path.suffix == ".html":
        return name == "index.html"
    return name in {
        "-verso-docs.json",
        "open-notes.json",
        "reader-location.json",
        "reader-notes.json",
        "release.json",
        "search-book.json",
        "xref.json",
    }


def verify() -> None:
    errors: list[str] = []
    total = 0
    for edition in (SITE, SITE / "ko"):
        notice = (edition / NOTICE).read_text(encoding="utf-8")
        parts = {
            match[1]: part
            for part in re.split(r"\n={20,}\n", notice)
            if (match := re.match(r"\s*\[([\w-]+)\]", part))
        }
        for component, marker in COPYRIGHT.items():
            if marker not in parts.get(component, ""):
                errors.append(f"{edition.name}: missing {component} license notice")
        for path in edition.rglob("*"):
            rel = path.relative_to(edition)
            if not path.is_file() or (edition == SITE and rel.parts[0] == "ko"):
                continue
            total += 1
            if not is_known(rel):
                errors.append(f"{edition.name}/{rel}: no license inventory rule")
            if rel.name != "index.html" or rel.parts[0] in {"search", "find"}:
                continue
            html = path.read_text(encoding="utf-8")
            footer = re.findall(r'<footer class="license-notice">.*?</footer>', html, re.S)
            if len(footer) != 1 or any(
                term not in footer[0] for term in ("CC BY 4.0", "Apache-2.0", NOTICE, "README.md#라이선스")
            ):
                errors.append(f"{edition.name}/{rel}: incomplete license footer")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"{total} published files covered by the license inventory.")


if __name__ == "__main__":
    verify()
