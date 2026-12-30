"""Generate static HTML Lean 4 source viewer pages for all PLDeep modules with #decl anchors."""
from html import escape
from pathlib import Path
from urllib.parse import quote
import re
import shutil

DEEP_LEAN_THEME_BOOTSTRAP = (
    '<script data-textbook-theme-sync>'
    '(()=>{const d=document.documentElement,'
    'mDark=typeof matchMedia==="function"?matchMedia("(prefers-color-scheme: dark)"):null,'
    'mForced=typeof matchMedia==="function"?matchMedia("(forced-colors: active)"):null;'
    'function s(){try{'
    'let m="system";'
    'const r=localStorage.getItem("textbook-reader:theme")??localStorage.getItem("pl-reader:theme");'
    'if(r){let p=r;try{p=JSON.parse(r);}catch{}if(p==="light"||p==="dark"||p==="system")m=p;}'
    'else{const l=localStorage.getItem("pl-deep-book-theme");if(l==="light"||l==="dark")m=l;}'
    'd.style.colorScheme=(m==="light"||m==="dark")?m:"";'
    'const f=Boolean(mForced&&mForced.matches),p=Boolean(mDark&&mDark.matches);'
    'd.toggleAttribute("data-textbook-dark",!f&&(m==="dark"||(m==="system"&&p)));'
    '}catch{'
    'const f=Boolean(mForced&&mForced.matches),p=Boolean(mDark&&mDark.matches);'
    'd.toggleAttribute("data-textbook-dark",!f&&p);'
    '}}'
    's();addEventListener("storage",s);'
    'if(mDark)mDark.addEventListener("change",s);'
    'if(mForced)mForced.addEventListener("change",s);'
    '})();'
    '</script>'
)

ROOT = Path(__file__).resolve().parents[1]
LEAN_ROOT = ROOT / "lean"
REPO = "https://github.com/Maokami/pl-deep-book"
REPO_BLOB = f"{REPO}/blob/main/lean"
CODESPACES_URL = "https://codespaces.new/Maokami/pl-deep-book?quickstart=1"
LIVE_LEAN_URL = "https://live.lean-lang.org/"

DECLARATION_RE = re.compile(
    r"^\s*(?:@\[[^\]]+\]\s*)*(?:(?:private|noncomputable|protected|partial|unsafe)\s+)*"
    r"(?:inductive|structure|theorem|lemma|abbrev|def|class|instance)\s+([\w']+(?:\.[\w']+)*)"
)
CONSTRUCTOR_RE = re.compile(r"^\s*\|\s+([\w']+)\s*(?:[:({](?!:)|$)")

LEAN_TOKENS_RE = re.compile(
    r"--[^\n]*|/-[\s\S]*?-/|\"(?:[^\"\\]|\\.)*\"|#[a-zA-Z]+|[\w'!?₀-₉]+|.",
    re.S,
)
LEAN_KEYWORDS = frozenset(
    (
        "import namespace end open section variable universe theorem lemma def abbrev example "
        "inductive structure class instance where deriving match with let in fun by do if then else "
        "forall have show from exact apply intro cases induction rfl simp rw constructor private "
        "noncomputable protected Prop Type Sort set_option #check #eval #print obtain rcases "
        "generalize subst change"
    ).split()
)

SOURCE_CSS = """
:root {
  --lean-ink: #192631;
  --lean-muted: #526578;
  --lean-accent: #20554a;
  --lean-accent-dark: #163d35;
  --lean-border: #dfe6e9;
  --lean-surface: #f5f8f7;
  --lean-canvas: #ffffff;
  --lean-hover: #eef4f2;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font: 1rem/1.6 system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif;
  color: var(--lean-ink);
  background: var(--lean-canvas);
}
a { color: var(--lean-accent); }
a:hover { color: var(--lean-accent-dark); }
.lean-header {
  border-bottom: 1px solid var(--lean-border);
  background: var(--lean-surface);
}
.lean-header-inner {
  max-width: 74rem;
  margin: 0 auto;
  padding: 0.72rem 1.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}
.lean-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.55rem;
  font-size: 0.92rem;
}
.lean-nav a {
  color: var(--lean-ink);
  text-decoration: none;
  font-weight: 500;
}
.lean-nav a:hover,
.lean-nav a:focus-visible {
  color: var(--lean-accent);
  text-decoration: underline;
  text-underline-offset: 0.18em;
}
.lean-nav .lean-brand { font-weight: 650; }
.lean-nav .lean-sep { color: #95a5ae; user-select: none; }
.lean-nav .lean-current { color: var(--lean-accent); font-weight: 600; }
.lean-editions {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.86rem;
}
.lean-edition-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.24rem 0.62rem;
  border: 1px solid var(--lean-border);
  border-radius: 4px;
  background: var(--lean-canvas);
  color: var(--lean-ink);
  text-decoration: none;
  font-weight: 500;
  white-space: nowrap;
}
.lean-edition-pill:hover,
.lean-edition-pill:focus-visible {
  background: var(--lean-hover);
  border-color: var(--lean-accent);
  color: var(--lean-accent-dark);
}
main {
  max-width: 74rem;
  margin: 0 auto;
  padding: 1.75rem 1.5rem 2.5rem;
}
h1 {
  margin: 0 0 0.45rem;
  font-size: clamp(1.4rem, 1.8vw + 0.95rem, 1.85rem);
  line-height: 1.28;
  letter-spacing: -0.015em;
  overflow-wrap: anywhere;
}
.lean-title-ko { font-weight: 500; font-size: 0.72em; color: var(--lean-muted); }
.lean-intro {
  margin: 0.25rem 0 1.2rem;
  color: var(--lean-muted);
  font-size: 0.95rem;
  line-height: 1.62;
  max-width: 58rem;
  word-break: keep-all;
}
.lean-module-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.55rem;
  margin: 0.35rem 0 1rem;
  color: var(--lean-muted);
  font-size: 0.9rem;
}
.lean-ch-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.16rem 0.58rem;
  border: 1px solid var(--lean-border);
  border-radius: 999px;
  background: var(--lean-surface);
  color: var(--lean-accent);
  font-weight: 600;
  font-size: 0.82rem;
  text-decoration: none;
}
.lean-ch-pill:hover,
.lean-ch-pill:focus-visible {
  background: var(--lean-hover);
  border-color: var(--lean-accent);
}
.lean-decl-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.32rem;
  margin: 0.5rem 0 1rem;
}
.lean-decl-chip {
  padding: 0.14rem 0.48rem;
  border: 1px solid var(--lean-border);
  border-radius: 4px;
  background: var(--lean-surface);
  font: 500 0.8rem/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  text-decoration: none;
}
.lean-group { margin: 2rem 0 0; }
.lean-group:first-of-type { margin-top: 1.35rem; }
.lean-group h2 {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.7rem;
  margin: 0 0 0.35rem;
  padding-bottom: 0.45rem;
  border-bottom: 1.5px solid var(--lean-border);
  color: var(--lean-accent);
  font-size: 1.06rem;
  font-weight: 650;
}
.lean-group-ko { font-size: 0.88rem; font-weight: 500; color: var(--lean-muted); }
.lean-module-list { list-style: none; margin: 0; padding: 0; }
.lean-module-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  border-bottom: 1px solid var(--lean-border);
  padding: 0.25rem 0;
}
.lean-module-row:hover { background: var(--lean-surface); }
.lean-module-link {
  flex: 1 1 18rem;
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  padding: 0.45rem 0.55rem;
  color: var(--lean-ink);
  text-decoration: none;
}
.lean-module-link:hover,
.lean-module-link:focus-visible { color: var(--lean-accent); }
.lean-ch-badge {
  flex: 0 0 4.6rem;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--lean-muted);
  font-variant-numeric: tabular-nums;
}
.lean-module-info {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}
.lean-module-name {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.93rem;
  font-weight: 600;
}
.lean-module-desc { font-size: 0.85rem; color: var(--lean-muted); }
.lean-row-links {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding-inline-end: 0.5rem;
}
.lean-row-pill {
  padding: 0.22rem 0.54rem;
  border: 1px solid var(--lean-border);
  border-radius: 4px;
  background: var(--lean-canvas);
  color: var(--lean-accent);
  font-size: 0.78rem;
  font-weight: 550;
  text-decoration: none;
  white-space: nowrap;
}
.lean-row-pill:hover { background: var(--lean-accent); color: #fff; }
pre {
  background: var(--lean-surface);
  border: 1px solid var(--lean-border);
  border-radius: 5px;
  padding: 1rem 1.1rem;
  overflow-x: auto;
  tab-size: 2;
  font: 0.91rem/1.56 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
pre code .keyword { color: #6f2da8; font-weight: 600; }
pre code .comment { color: #5b6d7a; font-style: italic; }
pre code .string { color: #1d5c3f; }
.license-notice {
  margin-top: 2.25rem;
  padding-top: 0.8rem;
  border-top: 1px solid var(--lean-border);
  font-size: 0.85rem;
  color: var(--lean-muted);
}
.license-notice p { margin: 0; line-height: 1.5; }
@media screen and (forced-colors: none) {
  html[data-textbook-dark] {
    color-scheme: dark;
    --lean-ink: #e6edf3;
    --lean-muted: #abbac7;
    --lean-accent: #9be3cb;
    --lean-accent-dark: #c2f3e2;
    --lean-border: #516471;
    --lean-surface: #202a32;
    --lean-canvas: #151a20;
    --lean-hover: #293641;
  }
  html[data-textbook-dark] pre code .keyword { color: #e2c4ff; }
  html[data-textbook-dark] pre code .comment { color: #9fb1bf; }
  html[data-textbook-dark] pre code .string { color: #a7e8bc; }
}
""".lstrip()

PART_GROUPS = (
    (
        "part-1",
        "Part I · M1 Foundations of Proof & Induction",
        "Part I · M1 증명의 기초와 귀납 구조 (W01–W08)",
        ("w01", "w02", "w03", "w04", "w05", "w06", "w07", "w08"),
    ),
    (
        "part-2-m2",
        "Part II · M2 Untyped λ-Calculus & Operational Semantics",
        "Part II · M2 λ-계산과 연산 의미론 (M2-1–M2-4)",
        ("m2-1", "m2-2", "m2-3", "m2-4"),
    ),
    (
        "part-2-m3",
        "Part II · M3 Type Systems, Polymorphism & Inference",
        "Part II · M3 타입 시스템·다형성·추론 (M3-1–M3-6)",
        ("m3-1", "m3-2", "m3-3", "m3-4", "m3-5", "m3-6"),
    ),
    (
        "part-2-m4",
        "Part II · M4 Program Equivalence & Abstract Machines",
        "Part II · M4 프로그램 동치·논리 관계·추상 기계 (M4-1–M4-5)",
        ("m4-1", "m4-2", "m4-3", "m4-4", "m4-5"),
    ),
    (
        "part-2-m5",
        "Part II · M5 Dependent Type Theory, NbE & Kernels",
        "Part II · M5 의존 타입 이론·NbE·형식 커널 (M5-1–M5-6)",
        ("m5-1", "m5-2", "m5-3", "m5-4", "m5-5", "m5-6"),
    ),
    (
        "part-2-m6",
        "Part II · M6 Category Theory, Domains & Monads",
        "Part II · M6 범주론·표시 의미론·계산 효과 (M6-1–M6-3)",
        ("m6-1", "m6-2", "m6-3"),
    ),
    (
        "part-2-m7",
        "Part II · M7 Program Verification & Abstract Interpretation",
        "Part II · M7 Hoare 논리·분리 논리·요약 해석 (M7-1–M7-3)",
        ("m7-1", "m7-2", "m7-3"),
    ),
    (
        "part-2-m8",
        "Part II · M8 Substructural Ownership & Concurrency",
        "Part II · M8 부분구조 타입·소유권·동시성 (M8-1–M8-2)",
        ("m8-1", "m8-2"),
    ),
    (
        "part-3-tb",
        "Part III · Track B Advanced Semantics & Verified Compiler",
        "Part III · 트랙 B 심화 의미론과 검증 컴파일러 (TB-1–TB-6)",
        ("tb-1", "tb-2", "tb-3", "tb-4", "tb-5", "tb-6"),
    ),
)

LAB_DESCRIPTIONS = {
    "Twice": ("Twice application: types, relational invariance, effects & Vec length", "두 번 적용하기: 타입·표현 독립성·효과·의존 길이"),
    "Index": ("Bounds-check elimination & non-aliasing array writes", "배열 범위 검사 제거와 비별칭 쓰기 보존"),
    "Bag": ("Multiset quotient by permutation & well-defined sum", "순열 동치에 의한 다중집합 몫과 합 연산 승격"),
    "ScopeLab": ("Lexical closure environment vs caller dynamic environment", "렉시컬 클로저 환경 vs 호출자 동적 환경 대조"),
    "OwnershipLab": ("Linear resource handle vs underlying owned value", "선형 자원 이름과 실제 소유 자원의 분리 추적"),
    "FinalLab": ("Soundness vs conservative incompleteness of translation validation", "번역 검증기의 건전성과 보수적 거절 반례"),
}


def cid_to_mod(cid: str) -> str:
    return cid.upper().replace("-", "" if cid.startswith("tb") else "_")


def highlight_lean_line(line: str) -> str:
    parts = []
    for match in LEAN_TOKENS_RE.finditer(line):
        word = match.group(0)
        safe = escape(word)
        if word.startswith("--") or word.startswith("/-"):
            parts.append(f'<span class="comment">{safe}</span>')
        elif word.startswith('"'):
            parts.append(f'<span class="string">{safe}</span>')
        elif word in LEAN_KEYWORDS:
            parts.append(f'<span class="keyword">{safe}</span>')
        else:
            parts.append(safe)
    return "".join(parts)


def render_highlighted_source(source: str) -> tuple[str, list[str]]:
    seen_anchors: set[str] = set()
    ordered_decls: list[str] = []
    rendered_lines: list[str] = []
    in_block_comment = 0

    for line in source.splitlines():
        # Track nested /- ... -/ comments roughly for declaration matching
        stripped = line.strip()
        decl_name = None
        if in_block_comment == 0 and not stripped.startswith("--"):
            m_decl = DECLARATION_RE.match(line)
            if m_decl:
                candidate = m_decl.group(1)
                if candidate != "_":
                    decl_name = candidate
            elif "=>" not in line:
                m_ctor = CONSTRUCTOR_RE.match(line)
                if m_ctor:
                    candidate = m_ctor.group(1)
                    if candidate not in LEAN_KEYWORDS and candidate != "_":
                        decl_name = candidate
        in_block_comment += line.count("/-") - line.count("-/")
        if in_block_comment < 0:
            in_block_comment = 0

        highlighted = highlight_lean_line(line)
        if decl_name and decl_name not in seen_anchors:
            seen_anchors.add(decl_name)
            ordered_decls.append(decl_name)
            anchor = escape(decl_name, quote=True)
            rendered_lines.append(f'<span id="{anchor}">{highlighted}</span>')
        else:
            rendered_lines.append(highlighted)

    return "<pre><code>" + "\n".join(rendered_lines) + "\n</code></pre>", ordered_decls


def _license_footer(root_prefix: str) -> str:
    return (
        '<footer class="license-notice"><p>'
        'Text: CC BY 4.0 · Code: Apache-2.0 · '
        f'<a href="{root_prefix}static/THIRD-PARTY-NOTICES.txt">Third-party notices</a> · '
        f'<a href="{REPO}/blob/main/README.md#라이선스">README.md#라이선스</a>'
        "</p></footer>"
    )


def _page_shell(
    *,
    title: str,
    heading_html: str,
    body_html: str,
    root_prefix: str,
    lean_prefix: str,
    is_index: bool = False,
) -> str:
    trail = (
        '<span class="lean-current">Lean 4 sources</span>'
        if is_index
        else f'<a href="{lean_prefix}index.html">Lean 4 sources</a>'
    )
    page_title = (
        "Lean 4 sources · The Mathematics of Reading Programs"
        if is_index
        else f"{escape(title)} · Lean 4 sources"
    )
    js_tag = (
        f'<script defer src="{root_prefix}static/lean-playground.js"></script>'
    )
    return (
        '<!doctype html>\n'
        '<html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        f"<title>{page_title}</title>"
        f"{DEEP_LEAN_THEME_BOOTSTRAP}"
        f'<link rel="stylesheet" href="{lean_prefix}source.css">'
        f'<link rel="stylesheet" href="{root_prefix}static/lean-playground.css">'
        f"{js_tag}</head>\n"
        '<body><header class="lean-header"><div class="lean-header-inner">'
        f'<nav class="lean-nav" aria-label="Breadcrumb">'
        f'<a class="lean-brand" href="{root_prefix}index.html">The Mathematics of Reading Programs</a>'
        f'<span class="lean-sep" aria-hidden="true">/</span>{trail}</nav>'
        '<div class="lean-editions" aria-label="Return to textbook">'
        f'<a class="lean-edition-pill" href="{root_prefix}index.html">← English book</a>'
        f'<a class="lean-edition-pill" lang="ko" href="{root_prefix}ko/index.html">← 한국어판 목차</a>'
        "</div></div></header>\n"
        f"<main><h1>{heading_html}</h1>{body_html}{_license_footer(root_prefix)}</main></body></html>\n"
    )


def _playground_href(playground_url: str | None, project: str, rel_lean: str, source: str) -> str:
    if playground_url:
        raw = f"https://raw.githubusercontent.com/Maokami/pl-deep-book/main/lean/{rel_lean}"
        return f"{playground_url}/#project={quote(project, safe='')}&url={quote(raw, safe='')}"
    return f"{LIVE_LEAN_URL}#code={quote(source, safe='')}"


def build_all_lean_pages(
    site: Path,
    chapter_titles_en: dict[str, str],
    chapter_titles_ko: dict[str, str],
    *,
    playground_url: str | None = None,
    project: str = "PLDeep",
) -> dict[str, list[str]]:
    """Copy all lean/PLDeep/**/*.lean sources and emit HTML viewers + lean/index.html.

    Returns a mapping from canonical viewer relative URL (e.g. 'lean/PLDeep/W01.html') to declaration names.
    """
    out_lean = site / "lean"
    out_lean.mkdir(parents=True, exist_ok=True)
    (out_lean / "source.css").write_text(SOURCE_CSS, encoding="utf-8")

    # Map chapter stems back to chapter IDs (e.g. W01 -> w01, M2_1 -> m2-1, TB1 -> tb-1)
    mod_to_cid: dict[str, str] = {}
    for _, _, _, cids in PART_GROUPS:
        for cid in cids:
            mod_to_cid[cid_to_mod(cid)] = cid

    lean_files = [LEAN_ROOT / "PLDeep.lean", *sorted((LEAN_ROOT / "PLDeep").rglob("*.lean"))]
    declarations_by_url: dict[str, list[str]] = {}

    for src_file in lean_files:
        rel_lean = src_file.relative_to(LEAN_ROOT).as_posix()  # e.g. 'PLDeep/W01.lean'
        source_text = src_file.read_text(encoding="utf-8")

        # 1. Copy raw .lean file so all raw downloads resolve with HTTP 200
        raw_dest = out_lean / rel_lean
        raw_dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src_file, raw_dest)

        # 2. Highlight code & collect declaration anchors
        code_html, decls = render_highlighted_source(source_text)

        parts = src_file.relative_to(LEAN_ROOT).with_suffix("").parts  # ('PLDeep', 'W01') or ('PLDeep', 'Solutions', 'W01')
        module_title = ".".join(parts)
        if len(parts) == 1:
            flat_name = parts[0]  # 'PLDeep'
        elif len(parts) == 2:
            flat_name = parts[1]  # 'W01', 'Sample'
        else:
            flat_name = ".".join(parts[1:])  # 'Solutions.W01', 'Workbook.W01', 'Labs.Twice'

        stem = parts[-1]
        kind_subdir = parts[1] if len(parts) >= 3 else ""
        cid = mod_to_cid.get(stem)

        pg_href = _playground_href(playground_url, project, rel_lean, source_text)
        gh_href = f"{REPO_BLOB}/{rel_lean}"

        # Emit BOTH nested `lean/PLDeep/.../<Stem>.html` AND flat `lean/<FlatName>.html`!
        nested_html_path = out_lean / Path(rel_lean).with_suffix(".html")
        flat_html_path = out_lean / f"{flat_name}.html"

        targets_to_write = [nested_html_path]
        if flat_html_path != nested_html_path:
            targets_to_write.append(flat_html_path)

        for html_dest in targets_to_write:
            html_dest.parent.mkdir(parents=True, exist_ok=True)
            depth_from_lean = len(html_dest.relative_to(out_lean).parts) - 1
            lean_prefix = "../" * depth_from_lean
            root_prefix = "../" * (depth_from_lean + 1)
            raw_href = lean_prefix + rel_lean

            toolbar = (
                '<div class="lean-toolbar" role="region" aria-label="Lean source actions">'
                f'<a class="lean-action-btn" download href="{escape(raw_href, quote=True)}">Download .lean ↓</a>'
                f'<a class="lean-action-btn" href="{escape(gh_href, quote=True)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a>'
                f'<a class="lean-action-btn" href="{escape(CODESPACES_URL, quote=True)}" target="_blank" rel="noopener noreferrer">Open in GitHub Codespaces ↗</a>'
                f'<a class="lean-action-btn lean-playground-btn" href="{escape(pg_href, quote=True)}" target="_blank" rel="noopener noreferrer">Run in Lean 4 Web ↗</a>'
                '<span class="lean-target-badge" hidden aria-live="polite"></span>'
                "</div>"
            )

            pills = []
            if cid:
                ch_en = chapter_titles_en.get(cid, cid.upper())
                ch_ko = chapter_titles_ko.get(cid, cid.upper())
                if kind_subdir == "Workbook":
                    pills.append(
                        f'<a class="lean-ch-pill" href="{root_prefix}workbook-{cid}/index.html">← Workbook {escape(cid.upper())} (EN)</a>'
                    )
                    pills.append(
                        f'<a class="lean-ch-pill" lang="ko" href="{root_prefix}ko/workbook-{cid}/index.html">← 별책 {escape(cid.upper())} (한국어)</a>'
                    )
                pills.append(
                    f'<a class="lean-ch-pill" href="{root_prefix}chapter-{cid}/index.html">← {escape(cid.upper())} · {escape(ch_en)}</a>'
                )
                pills.append(
                    f'<a class="lean-ch-pill" lang="ko" href="{root_prefix}ko/chapter-{cid}/index.html">← {escape(cid.upper())} · {escape(ch_ko)}</a>'
                )
                if kind_subdir == "":
                    pills.append(
                        f'<a class="lean-ch-pill" href="{lean_prefix}PLDeep/Solutions/{stem}.html">Solutions ({stem}) →</a>'
                    )
                    pills.append(
                        f'<a class="lean-ch-pill" href="{lean_prefix}PLDeep/Workbook/{stem}.html">Workbook ({stem}) →</a>'
                    )
            elif kind_subdir == "Labs":
                pills.append(f'<a class="lean-ch-pill" lang="ko" href="{root_prefix}ko/labs/index.html">← 보충 Lean 실습</a>')
                if stem == "Twice":
                    pills.append(f'<a class="lean-ch-pill" href="{root_prefix}first-lesson/index.html">← First Lesson</a>')
                    pills.append(f'<a class="lean-ch-pill" lang="ko" href="{root_prefix}ko/first-lesson/index.html">← 첫 수업</a>')
            elif stem == "Sample":
                pills.append(f'<a class="lean-ch-pill" lang="ko" href="{root_prefix}ko/sample/index.html">← 샘플 장</a>')

            meta_bar = f'<p class="lean-module-meta">{"".join(pills)}</p>' if pills else ""
            chips = (
                '<div class="lean-decl-chips" aria-label="Declarations">'
                + "".join(
                    f'<a class="lean-decl-chip" href="#{escape(d, quote=True)}">{escape(d)}</a>'
                    for d in decls[:32]
                )
                + "</div>"
                if decls
                else ""
            )

            html_doc = _page_shell(
                title=module_title,
                heading_html=escape(module_title),
                body_html=toolbar + meta_bar + chips + code_html,
                root_prefix=root_prefix,
                lean_prefix=lean_prefix,
                is_index=False,
            )
            html_dest.write_text(html_doc, encoding="utf-8")

        declarations_by_url[f"lean/PLDeep/{Path(rel_lean).relative_to('PLDeep').with_suffix('.html').as_posix()}" if rel_lean.startswith("PLDeep/") else "lean/PLDeep.html"] = decls

    # 3. Render grouped lean/index.html
    index_toolbar = (
        '<div class="lean-toolbar" role="region" aria-label="Lean environment actions">'
        f'<a class="lean-action-btn" href="{escape(REPO + "/tree/main/lean/PLDeep", quote=True)}" target="_blank" rel="noopener noreferrer">Browse on GitHub ↗</a>'
        f'<a class="lean-action-btn" href="{escape(CODESPACES_URL, quote=True)}" target="_blank" rel="noopener noreferrer">Open in GitHub Codespaces ↗</a>'
        f'<a class="lean-action-btn lean-playground-btn" href="{escape(playground_url + "/#project=" + quote(project, safe="") if playground_url else LIVE_LEAN_URL, quote=True)}" target="_blank" rel="noopener noreferrer">Open Lean 4 Web ↗</a>'
        "</div>"
    )
    intro = (
        '<p class="lean-intro">'
        "Machine-checked Lean 4 formalizations for all 43 chapters, 43 exercise solution sheets, "
        "43 extra workbook suites (129+ theorems), and 6 supplementary labs — verified with zero <code>sorry</code> or custom axioms. "
        '<span lang="ko">본편 43장 모듈, 연습 답안 43개, 별책 추가 연습 43개, 보충 실습 6종 전체의 기계 검증된 Lean 4 소스입니다.</span>'
        "</p>"
    )

    sections_html: list[str] = []
    for group_id, title_en, title_ko, cids in PART_GROUPS:
        rows: list[str] = []
        for cid in cids:
            mod = cid_to_mod(cid)
            ch_en = chapter_titles_en.get(cid, cid.upper())
            ch_ko = chapter_titles_ko.get(cid, cid.upper())
            decl_count = len(declarations_by_url.get(f"lean/PLDeep/{mod}.html", []))
            rows.append(
                f'<li class="lean-module-row" data-lean-module="{escape(mod, quote=True)}">'
                f'<a class="lean-module-link" href="PLDeep/{escape(mod, quote=True)}.html">'
                f'<span class="lean-ch-badge">{escape(cid.upper())}</span>'
                f'<span class="lean-module-info"><strong class="lean-module-name">PLDeep.{escape(mod)}</strong>'
                f'<span class="lean-module-desc">{escape(ch_en)} · <span lang="ko">{escape(ch_ko)}</span> ({decl_count} decls)</span></span></a>'
                f'<span class="lean-row-links">'
                f'<a class="lean-row-pill" href="PLDeep/Solutions/{escape(mod, quote=True)}.html">Solutions</a>'
                f'<a class="lean-row-pill" href="PLDeep/Workbook/{escape(mod, quote=True)}.html">Workbook</a>'
                f'<a class="lean-row-pill" download href="PLDeep/{escape(mod, quote=True)}.lean">.lean ↓</a>'
                f"</span></li>"
            )
        sections_html.append(
            f'<section class="lean-group" id="group-{escape(group_id, quote=True)}">'
            f'<h2>{escape(title_en)} <span class="lean-group-ko" lang="ko">{escape(title_ko)}</span></h2>'
            f'<ul class="lean-module-list">{"".join(rows)}</ul></section>'
        )

    # Supplementary Labs + Sample group
    lab_rows: list[str] = []
    for lab_name, (desc_en, desc_ko) in LAB_DESCRIPTIONS.items():
        lab_rows.append(
            f'<li class="lean-module-row" data-lean-module="Labs.{escape(lab_name, quote=True)}">'
            f'<a class="lean-module-link" href="PLDeep/Labs/{escape(lab_name, quote=True)}.html">'
            f'<span class="lean-ch-badge">LAB</span>'
            f'<span class="lean-module-info"><strong class="lean-module-name">PLDeep.Labs.{escape(lab_name)}</strong>'
            f'<span class="lean-module-desc">{escape(desc_en)} · <span lang="ko">{escape(desc_ko)}</span></span></span></a>'
            f'<span class="lean-row-links">'
            f'<a class="lean-row-pill" download href="PLDeep/Labs/{escape(lab_name, quote=True)}.lean">.lean ↓</a>'
            f"</span></li>"
        )
    lab_rows.append(
        '<li class="lean-module-row" data-lean-module="Sample">'
        '<a class="lean-module-link" href="PLDeep/Sample.html">'
        '<span class="lean-ch-badge">SAMPLE</span>'
        '<span class="lean-module-info"><strong class="lean-module-name">PLDeep.Sample</strong>'
        '<span class="lean-module-desc">Sample conjunction swap derivation · <span lang="ko">샘플 장 논리곱 교환 증명</span></span></span></a>'
        '<span class="lean-row-links"><a class="lean-row-pill" download href="PLDeep/Sample.lean">.lean ↓</a></span></li>'
    )
    sections_html.append(
        '<section class="lean-group" id="group-labs">'
        '<h2>Supplementary Lean 4 Labs &amp; Sample <span class="lean-group-ko" lang="ko">보충 실습 6종 및 샘플 모듈</span></h2>'
        f'<ul class="lean-module-list">{"".join(lab_rows)}</ul></section>'
    )

    index_html = _page_shell(
        title="Lean 4 sources",
        heading_html='Lean 4 sources <span class="lean-title-ko" lang="ko">· 기계 검증 형식화 소스</span>',
        body_html=index_toolbar + intro + "".join(sections_html),
        root_prefix="../",
        lean_prefix="",
        is_index=True,
    )
    (out_lean / "index.html").write_text(index_html, encoding="utf-8")
    return declarations_by_url
