#!/usr/bin/env node
/**
 * Strict TypeScript Markdown-to-Verso Compiler for pl-deep-book (《프로그램을 읽는 수학》).
 * - Validates translations/manifest.json SHA-256 parity and zero untranslated Hangul in translations/en/**
 * - Enforces verso/term-evidence.json terminology SSOT (zero forbidden term drift)
 * - Renders build-time font-free MathML via vendor/katex.cjs (output: 'mathml')
 * - Compiles semantic Markdown directives:
 *     :::chapter-guide, :::key-terms, :::annotated-formula, :::diagram <id>, :::proof-exercise
 * - Emits 4-drawer .chapter-appendix endmatter (exercises, glossary, sources, progress)
 * - Emits structured 3-Part / 9-Module home overview & reading paths for DeepBook and DeepBookEn
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderRegisteredDiagram } from '../ts/diagrams/figures.ts';
import katex from './vendor/katex.cjs';
import {
  Marked,
  Parser,
  TextRenderer,
  type MarkedToken,
  type RendererThis,
  type TokenizerThis,
} from './vendor/marked.mjs';

interface PageEntry {
  id: string;
  folder: string;
  path: string;
  source?: string;
  english?: string;
  titleKo?: string;
  titleEn?: string;
}

interface ManifestEntry {
  ko: string;
  en: string;
}

interface TermEvidenceRow {
  ko: string;
  en: string;
  first_chapter: string;
  first_href: string;
  meaning_ko: string;
  meaning_en: string;
  forbidden?: string[];
}

const scripts = dirname(fileURLToPath(import.meta.url));
const root = dirname(scripts);
const leanSources = new Set<string>();

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] ?? ch));

const slug = (value: string): string =>
  value
    .normalize('NFC')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s+/g, '-');

function renderMath(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, { displayMode, output: 'mathml', trust: false, maxExpand: 500 });
  } catch (error) {
    if (!(error instanceof katex.ParseError)) throw error;
    console.warn(`수식 렌더링 실패: ${tex}`);
    return `<code class="math-fallback">${escapeHtml(tex)}</code>`;
  }
}

const leanTokens = /--[^\n]*|\/-[\s\S]*?-\/|"(?:[^"\\]|\\.)*"|#[a-zA-Z]+|[\p{L}\p{N}_'!?]+|[^]/gu;
const leanKeywords = new Set(
  (
    'import namespace end open section variable universe theorem lemma def abbrev example ' +
    'inductive structure class instance where deriving match with let in fun by do if then else ' +
    'forall have show from exact apply intro cases induction rfl simp rw constructor private ' +
    'Prop Type Sort set_option #check #eval #print obtain rcases generalize subst change'
  ).split(' ')
);

function highlightLean(source: string): string {
  return Array.from(source.matchAll(leanTokens), ([word]) => {
    const safe = escapeHtml(word);
    if (word.startsWith('--') || word.startsWith('/-')) return `<span class="comment">${safe}</span>`;
    if (word.startsWith('"')) return `<span class="string">${safe}</span>`;
    return leanKeywords.has(word) ? `<span class="keyword">${safe}</span>` : safe;
  }).join('');
}

const CIRCLED_NUMBERS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];

let currentEnglish = false;
let currentPageId = 'page';
let diagramCounts = new Map<string, number>();

function createMarked(): Marked {
  return new Marked({
    renderer: {
      heading(this: RendererThis, token: MarkedToken): string {
        const depth = token.depth ?? 2;
        const text = token.text ?? '';
        const anchor = token.anchor ?? slug(text);
        return `<h${depth} id="${escapeHtml(anchor)}">${this.parser.parseInline(token.tokens ?? [])}</h${depth}>\n`;
      },
      code(token: MarkedToken): string {
        const text = token.text ?? '';
        const langToken = (token.lang ?? '').trim().split(/\s+/)[0] ?? '';
        const lean = langToken === 'lean' || langToken === 'lean4';
        return `<pre><code${lean ? ' class="lean"' : ''}>${lean ? highlightLean(text) : escapeHtml(text)}</code></pre>\n`;
      },
      html(token: MarkedToken): string {
        const text = token.text ?? '';
        if (/^\s*(?:<a id="[\p{L}\p{N}_-]+">(?:<\/a>)?|<\/a>)\s*$/u.test(text)) return text;
        return /^\s*<!--[^]*?-->\s*$/.test(text) ? '' : escapeHtml(text);
      },
      link(this: RendererThis, token: MarkedToken): string {
        const href = token.href ?? '';
        const label = this.parser.parseInline(token.tokens ?? []);
        if (/^[\w+.-]+:/.test(href) && !/^(https?|mailto):/i.test(href)) return label;
        const tooltip = token.title ? ` title="${escapeHtml(token.title)}"` : '';
        return `<a href="${escapeHtml(href)}"${tooltip}>${label}</a>`;
      },
    },
    extensions: [
      {
        name: 'semanticDirective',
        level: 'block',
        childTokens: ['titleTokens', 'bodyTokens', 'calloutTokens'],
        start(source: string): number {
          return source.search(/^ {0,3}:::(?:chapter-guide|key-terms|annotated-formula|diagram|proof-exercise)\b/m);
        },
        tokenizer(this: TokenizerThis, source: string): MarkedToken | undefined {
          const match =
            /^ {0,3}:::(chapter-guide|key-terms|annotated-formula|diagram|proof-exercise)(?:[ \t]+([^\n]*))?\n([\s\S]*?)^ {0,3}:::[ \t]*(?:\n|$)/m.exec(
              source
            );
          if (!match || match.index !== 0) return undefined;
          const kind = match[1];
          const arg = (match[2] ?? '').trim();
          const body = match[3].trim();

          if (kind === 'annotated-formula') {
            let formulaTex = '';
            const restLines: string[] = [];
            const mathMatch = /^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/.exec(body);
            let remainder = body;
            if (mathMatch) {
              formulaTex = mathMatch[1].trim();
              remainder = body.slice(mathMatch[0].length).trim();
            } else {
              const anyMath = /\$\$([\s\S]+?)\$\$/.exec(body);
              if (anyMath) {
                formulaTex = anyMath[1].trim();
                remainder = (body.slice(0, anyMath.index) + '\n' + body.slice(anyMath.index + anyMath[0].length)).trim();
              }
            }
            const items: MarkedToken[][] = [];
            let currentItem: string[] = [];
            for (const line of remainder.split('\n')) {
              const itemMatch = /^\s*\d+\.\s+(.*)$/.exec(line);
              if (itemMatch) {
                if (currentItem.length) items.push(this.lexer.inlineTokens(currentItem.join(' ').trim()));
                currentItem = [itemMatch[1]];
              } else if (currentItem.length && line.trim()) {
                currentItem.push(line.trim());
              } else if (line.trim()) {
                restLines.push(line);
              }
            }
            if (currentItem.length) items.push(this.lexer.inlineTokens(currentItem.join(' ').trim()));
            const calloutTokens = items.flat();
            return {
              type: 'semanticDirective',
              raw: match[0],
              directiveKind: kind,
              arg,
              formulaTex,
              titleTokens: arg ? this.lexer.inlineTokens(arg) : [],
              items,
              calloutTokens,
              bodyTokens: restLines.length ? this.lexer.blockTokens(restLines.join('\n')) : [],
            };
          }

          if (kind === 'diagram') {
            return {
              type: 'semanticDirective',
              raw: match[0],
              directiveKind: kind,
              arg,
              titleTokens: body ? this.lexer.inlineTokens(body.replace(/\n+/g, ' ')) : [],
              bodyTokens: [],
              calloutTokens: [],
            };
          }

          return {
            type: 'semanticDirective',
            raw: match[0],
            directiveKind: kind,
            arg,
            titleTokens: arg ? this.lexer.inlineTokens(arg) : [],
            bodyTokens: this.lexer.blockTokens(body),
            calloutTokens: [],
          };
        },
        renderer(this: RendererThis, token: MarkedToken): string {
          const kind = String(token.directiveKind ?? '');
          const titleTokens = (token.titleTokens as MarkedToken[] | undefined) ?? [];
          const bodyTokens = (token.bodyTokens as MarkedToken[] | undefined) ?? [];

          if (kind === 'chapter-guide') {
            const inner = this.parser
              .parse(bodyTokens)
              .replace(/<p>\s*<em>([^<]+?\.)<\/em>/g, '<p><strong>$1</strong>');
            return `<aside class="chapter-guide">\n${inner}</aside>\n`;
          }

          if (kind === 'key-terms') {
            const label = titleTokens.length
              ? this.parser.parseInline(titleTokens)
              : currentEnglish
                ? 'Key Terms &amp; Notation'
                : '핵심 용어와 기호';
            const inner = this.parser
              .parse(bodyTokens)
              .replace(/<table>/g, '<table class="key-terms-table tabular">');
            return (
              `<aside class="key-terms">` +
              `<div class="key-terms-head"><span class="key-terms-title">${label}</span></div>` +
              `${inner}</aside>\n`
            );
          }

          if (kind === 'annotated-formula') {
            const titleHtml = titleTokens.length
              ? `<div class="af-title">${this.parser.parseInline(titleTokens)}</div>`
              : '';
            const tex = String(token.formulaTex ?? '');
            const mathHtml = tex ? `<div class="af-math">${renderMath(tex, true)}</div>` : '';
            const items = (token.items as MarkedToken[][] | undefined) ?? [];
            const callouts = items.length
              ? `<ol class="af-callouts">${items
                  .map((inlineToks, idx) => {
                    const badge = CIRCLED_NUMBERS[idx] ?? String(idx + 1);
                    return `<li><span class="af-badge">${badge}</span><div class="af-body">${this.parser.parseInline(inlineToks)}</div></li>`;
                  })
                  .join('')}</ol>`
              : '';
            const extra = bodyTokens.length ? this.parser.parse(bodyTokens) : '';
            return `<aside class="annotated-formula">${titleHtml}${mathHtml}${callouts}${extra}</aside>\n`;
          }

          if (kind === 'diagram') {
            const diagramId = String(token.arg ?? '').trim();
            const prevCount = diagramCounts.get(diagramId) ?? 0;
            diagramCounts.set(diagramId, prevCount + 1);
            const scope =
              prevCount === 0 ? `${currentPageId}-${diagramId}` : `${currentPageId}-${diagramId}-${prevCount + 1}`;
            const captionHtml = titleTokens.length ? this.parser.parseInline(titleTokens) : '';
            return renderRegisteredDiagram(diagramId, scope, currentEnglish, captionHtml);
          }

          if (kind === 'proof-exercise') {
            const heading = titleTokens.length
              ? `<p class="proof-exercise-title"><strong>${this.parser.parseInline(titleTokens)}</strong></p>`
              : '';
            return `<div id="board-exercise" class="proof-exercise">${heading}${this.parser.parse(bodyTokens)}</div>\n`;
          }

          return this.parser.parse(bodyTokens);
        },
      },
      {
        name: 'blockMath',
        level: 'block',
        start(source: string): number {
          return source.search(/^ {0,3}\$\$/m);
        },
        tokenizer(source: string): MarkedToken | undefined {
          const match = /^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/.exec(source);
          if (match) return { type: 'blockMath', raw: match[0], tex: match[1].trim() };
          return undefined;
        },
        renderer(token: MarkedToken): string {
          return `<div class="display-math math display">${renderMath(String(token.tex ?? ''), true)}</div>\n`;
        },
      },
      {
        name: 'inlineMath',
        level: 'inline',
        start(source: string): number {
          return source.indexOf('$');
        },
        tokenizer(source: string): MarkedToken | undefined {
          const match = /^\$(?![\s$])((?:\\[^\n]|[^$\\\n])+?)\$/.exec(source);
          if (match && !/\s$/.test(match[1])) {
            return { type: 'inlineMath', raw: match[0], tex: match[1] };
          }
          return undefined;
        },
        renderer(token: MarkedToken): string {
          return renderMath(String(token.tex ?? ''), false);
        },
      },
      {
        name: 'solution',
        level: 'block',
        childTokens: ['summary', 'body'],
        start(source: string): number {
          return source.search(/^ {0,3}<details(?: open)?>/m);
        },
        tokenizer(this: TokenizerThis, source: string): MarkedToken | undefined {
          const match =
            /^ {0,3}<details( open)?>\s*<summary>([^]*?)<\/summary>([^]*?)<\/details>[ \t]*(?:\n|$)/i.exec(source);
          if (!match) return undefined;
          return {
            type: 'solution',
            raw: match[0],
            open: Boolean(match[1]),
            summary: this.lexer.inlineTokens(match[2].trim()),
            body: this.lexer.blockTokens(match[3].trim()),
          };
        },
        renderer(this: RendererThis, token: MarkedToken): string {
          const openAttr = token.open ? ' open' : '';
          const summaryTokens = (token.summary as MarkedToken[] | undefined) ?? [];
          const bodyTokens = (token.body as MarkedToken[] | undefined) ?? [];
          return (
            `<details${openAttr}><summary>${this.parser.parseInline(summaryTokens)}</summary>` +
            `${this.parser.parse(bodyTokens)}</details>\n`
          );
        },
      },
    ],
  });
}

const marked = createMarked();

const chapterIds = (await readFile(join(root, 'study/weeks'), 'utf8'))
  .trim()
  .split('\n')
  .map((row) => row.split('|')[0]);

async function readSkills(file: string): Promise<Map<string, string[]>> {
  return new Map(
    (await readFile(join(root, 'study', file), 'utf8'))
      .trim()
      .split('\n')
      .map((row): [string, string[]] => {
        const [id, ...items] = row.split('|');
        return [id, items];
      })
  );
}

const skills = await readSkills('skills.tsv');
const englishSkills = await readSkills('skills.en.tsv');

const chapters: PageEntry[] = chapterIds.map((id) => ({ id, folder: 'content', path: `chapter-${id}` }));
const pages: PageEntry[] = [
  { id: '00-intro', folder: 'content', path: 'guide' },
  { id: 'first-lesson', folder: 'study', path: 'first-lesson' },
  ...chapters,
  { id: 'labs', folder: 'study', path: 'labs' },
  { id: 'schedule', folder: 'study', path: 'schedule' },
  { id: 'diagnostic', folder: 'study', path: 'diagnostic' },
  { id: 'bridge', folder: 'study', path: 'bridge' },
  { id: '_sample', folder: 'content', path: 'sample' },
  { id: 'glossary', folder: 'content', path: 'glossary' },
  { id: 'sources', folder: 'content', path: 'sources' },
  ...chapterIds.map((id) => ({ id, folder: 'workbook', path: `workbook-${id}` })),
];

const bySource = new Map<string, string>(pages.map((page) => [`${page.folder}/${page.id}.md`, page.path]));

const supplementalTitles: Readonly<Record<string, string>> = {
  labs: 'Supplementary Lean labs',
  schedule: '120-week study plan',
  diagnostic: 'Readiness quiz',
  bridge: 'Reading alongside the PL lectures',
  _sample: 'Sample chapter',
  sources: 'Sources and further reading',
};

const manifest = JSON.parse(await readFile(join(root, 'translations/manifest.json'), 'utf8')) as Record<
  string,
  ManifestEntry
>;
const termEvidence = JSON.parse(await readFile(join(root, 'verso/term-evidence.json'), 'utf8')) as Record<
  string,
  TermEvidenceRow
>;

const digest = (value: string): string => createHash('sha256').update(value).digest('hex');

const koreanTextExceptions: { codeLines: string[]; properNames: string[] } = {
  codeLines: [],
  properNames: [],
};

function checkEnglish(source: string, file: string): void {
  let glossary = false;
  let fence = false;
  for (const [index, line] of source.split('\n').entries()) {
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      fence = !fence;
      glossary = false;
      continue;
    }
    if (!fence && /^\|\s*Korean\s*\|\s*English\s*\|/.test(trimmed)) glossary = true;
    else if (!trimmed.startsWith('|')) glossary = false;
    if (!fence && /^<a id="[\p{L}\p{N}_-]+"><\/a>$/u.test(trimmed)) continue;
    if (fence && koreanTextExceptions.codeLines.includes(trimmed)) continue;
    let readable = glossary ? trimmed.replace(/^\|[^|]*\|/, '') : trimmed;
    for (const properName of koreanTextExceptions.properNames) readable = readable.replaceAll(properName, '');
    if (/\p{Script=Hangul}/u.test(readable)) {
      throw new Error(`Untranslated Korean text: translations/en/${file}:${index + 1}`);
    }
  }
}

function checkForbiddenTerms(source: string, file: string): void {
  for (const [enKey, row] of Object.entries(termEvidence)) {
    for (const bad of row.forbidden ?? []) {
      if (bad && source.includes(bad)) {
        throw new Error(`Forbidden terminology drift in ${file}: "${bad}" (use canonical "${row.ko}" for ${enKey})`);
      }
    }
  }
}

const build = join(root, 'verso');
const fragments = join(build, '.fragments');
await mkdir(fragments, { recursive: true });

for (const page of pages) {
  page.source = await readFile(join(root, page.folder, `${page.id}.md`), 'utf8');
  const file = `${page.folder}/${page.id}.md`;
  if (page.folder === 'content' && chapterIds.includes(page.id)) {
    checkForbiddenTerms(page.source, file);
  }
  const translation = manifest[file];
  if (!translation) {
    if (page.path.startsWith('chapter-') || page.folder === 'workbook') {
      throw new Error(`Missing required English translation: ${file}`);
    }
    continue;
  }
  if (digest(page.source) !== translation.ko) throw new Error(`Source translation drift: ${file}`);
  page.english = await readFile(join(root, 'translations/en', file), 'utf8');
  if (digest(page.english) !== translation.en) throw new Error(`English translation drift: ${file}`);
  checkEnglish(page.english, file);
  delete manifest[file];
}
if (Object.keys(manifest).length) {
  throw new Error(`Unknown sources in translations/manifest.json: ${Object.keys(manifest).join(', ')}`);
}

function wrapChapterEndmatter(body: string, pageId: string, english: boolean): string {
  const exLabel = english ? 'Exercises' : '연습';
  const glLabel = english ? 'Glossary' : '용어풀이';
  const srLabel = english ? 'Sources and Further Reading' : '출처와 더 읽기';

  const defaults = english
    ? ['Define key concepts', 'Reconstruct a proof', 'Formalize in Lean', 'Compare with a source']
    : ['핵심 개념 정의', '대표 증명 재구성', 'Lean 형식화', '원전과 비교'];
  const labels = (english ? englishSkills : skills).get(pageId) ?? defaults;
  const checks = labels
    .map(
      (label, idx) =>
        `<p><label><input type="checkbox" data-study-check="${pageId}-${idx}"> ${escapeHtml(label)}</label></p>`
    )
    .join('');

  const h2Pattern = /<h2 id="([^"]+)">(.*?)<\/h2>/g;
  const h2Matches = [...body.matchAll(h2Pattern)];
  const findSectionIndex = (title: string): number =>
    h2Matches.findIndex((m) => m[2].replace(/<[^>]+>/g, '').trim() === title);

  const exIdx = findSectionIndex(exLabel);
  const glIdx = findSectionIndex(glLabel);
  const srIdx = findSectionIndex(srLabel);

  if (exIdx < 0 || glIdx < 0 || srIdx < 0 || !(exIdx < glIdx && glIdx < srIdx)) {
    // Fallback: append progress drawer if custom order.
    const prTitle = english ? 'Study Progress' : '학습 기록';
    return (
      body +
      `<section><details class="chapter-appendix" data-kind="progress"><summary><h2 id="${slug(prTitle)}">${prTitle}</h2></summary>` +
      checks +
      `<label>${english ? 'Notes' : '메모'}<textarea rows="3" data-study-check="${pageId}-notes"></textarea></label>` +
      `</details></section>`
    );
  }

  const exMatch = h2Matches[exIdx];
  const glMatch = h2Matches[glIdx];
  const srMatch = h2Matches[srIdx];

  const mainProse = body.slice(0, exMatch.index!);
  const exBody = body.slice(exMatch.index! + exMatch[0].length, glMatch.index!).trim();
  const glBody = body.slice(glMatch.index! + glMatch[0].length, srMatch.index!).trim();
  let srBody = body.slice(srMatch.index! + srMatch[0].length).trim();

  // Extract trailing ### 학습 점검 / ### 학습 점검표 / ### Check Your Understanding into Drawer 4!
  let selfCheckHtml = '';
  const checkHeadingMatch = /<h3 id="([^"]+)">\s*(?:학습 점검(?:표)?|Check Your Understanding)\s*<\/h3>([\s\S]*)$/.exec(
    srBody
  );
  let checkAnchorAlias = '';
  if (checkHeadingMatch) {
    checkAnchorAlias = `<span id="${escapeHtml(checkHeadingMatch[1])}"></span>`;
    selfCheckHtml = checkHeadingMatch[2].trim();
    srBody = srBody.slice(0, checkHeadingMatch.index).trim();
  }

  const exCount = (exBody.match(/<details\b/g) ?? []).length;
  const glCount = Math.max(0, (glBody.match(/<tr>/g) ?? []).length - 1);
  const modName = pageId.toUpperCase().replace('-', pageId.startsWith('tb') ? '' : '_');

  const exPreview = exCount
    ? `<span class="appendix-preview">${english ? `${exCount} items · Lean workbook` : `문항·해설 ${exCount}개 · Lean 실습`}</span>`
    : '';
  const glPreview = glCount
    ? `<span class="appendix-preview">${english ? `${glCount} terms` : `핵심 용어 ${glCount}개`}</span>`
    : '';
  const srPreview = `<span class="appendix-preview">${english ? `References · PLDeep.${modName}` : `원전 서지 · PLDeep.${modName}`}</span>`;
  const prPreview = `<span class="appendix-preview">${english ? `${labels.length} checks · Notes` : `역량 점검 ${labels.length}개 · 메모`}</span>`;
  const prHeading = english ? 'Self-Check &amp; Study Progress' : '학습 점검과 기록';
  const prId = english ? 'study-progress' : '학습-기록';

  const drawers = [
    `<section><details class="chapter-appendix" data-kind="exercises" open>` +
      `<summary>${exMatch[0]}${exPreview}</summary>\n${exBody}\n</details></section>`,
    `<section><details class="chapter-appendix" data-kind="glossary">` +
      `<summary>${glMatch[0]}${glPreview}</summary>\n${glBody}\n</details></section>`,
    `<section><details class="chapter-appendix" data-kind="sources">` +
      `<summary>${srMatch[0]}${srPreview}</summary>\n${srBody}\n</details></section>`,
    `<section><details class="chapter-appendix" data-kind="progress">` +
      `<summary><h2 id="${prId}">${prHeading}</h2>${prPreview}</summary>\n` +
      `${checkAnchorAlias}${selfCheckHtml ? `<div class="self-check-list">${selfCheckHtml}</div>` : ''}` +
      `<div class="study-progress-checks">${checks}` +
      `<label>${english ? 'Personal study log' : '장별 학습 메모'}<textarea rows="3" data-study-check="${pageId}-notes"></textarea></label>` +
      `</div>\n</details></section>`,
  ].join('\n');

  return `${mainProse}\n${drawers}\n`;
}

function buildHomeFragment(english: boolean, pageList: PageEntry[]): string {
  const byId = new Map(pageList.map((p) => [p.path, p]));
  const titleOf = (path: string): string => {
    const p = byId.get(path);
    if (!p) return path;
    return (english ? p.titleEn : p.titleKo) || p.id;
  };

  const renderGroup = (
    heading: string,
    desc: string,
    ids: readonly string[],
    prefix = 'chapter-'
  ): string => {
    const items = ids
      .map((id) => {
        const path = `${prefix}${id}`;
        const badge = id.toUpperCase();
        return (
          `<li><a href="${path}/"><span class="meeting-no">${escapeHtml(badge)}</span>` +
          `<span class="toc-entry-title">${escapeHtml(titleOf(path))}</span>` +
          `<span class="toc-status">Lean 4 ✓</span></a></li>`
        );
      })
      .join('');
    return `<section><h3>${escapeHtml(heading)}</h3><p>${escapeHtml(desc)}</p><ul>${items}</ul></section>`;
  };

  const pathsCard = english
    ? `<aside class="key-terms"><div class="key-terms-head"><span class="key-terms-title">Four Progressive Reading Paths</span></div>
<div class="table-scroll"><table class="key-terms-table tabular">
<thead><tr><th>Reading Path</th><th>Goal &amp; Audience</th><th>Chapters</th><th>Start Here</th></tr></thead>
<tbody>
<tr><td><strong>① 8-Week Proof Bootcamp</strong></td><td>Master judgments, natural deduction, induction, logic models, and decidability in Lean 4</td><td>W01–W08 (8 ch.)</td><td><a href="first-lesson/">First Lesson</a> · <a href="diagnostic/">16-Item Diagnostic</a></td></tr>
<tr><td><strong>② Core PL Engineer (24 Ch.)</strong></td><td>λ-calculus, STLC safety, System F, HM inference, bidirectional checking, logical relations, CEK, dependent Π/Σ &amp; NbE</td><td>W01–W04, M2-1–M2-3, M3, M4-1–M4-3, M4-5, M5-1–M5-2, M5-5–M5-6, M6-2–M6-3, M8-1</td><td><a href="guide/">How to Use This Book</a> · <a href="ko/bridge/">PL Lecture Bridge (KO)</a></td></tr>
<tr><td><strong>③ Program &amp; Compiler Verification</strong></td><td>Hoare VCG, Separation Logic, Abstract Interpretation, Forward Simulation, Translation Validation, Verified Stack Compiler</td><td>W01–W03, M2, M3-1, M4-1, M4-4, M6-2, M7-1–M7-3, TB-3–TB-6 (20 ch.)</td><td><a href="chapter-m7-1/">M7-1 Hoare Logic</a> · <a href="chapter-tb-6/">TB-6 Compiler</a></td></tr>
<tr><td><strong>④ Complete 120-Week Mastery</strong></td><td>All 43 chapters + 43 workbooks (344 problems) + 129+ Lean proofs across Parts I–III</td><td>All 43 chapters (W01–TB-6)</td><td><a href="ko/schedule/">120-Week Plan (KO)</a> · <a href="ko/labs/">6 Lean Labs (KO)</a></td></tr>
</tbody></table></div></aside>`
    : `<aside class="key-terms"><div class="key-terms-head"><span class="key-terms-title">독자별 4대 추천 학습 경로</span></div>
<div class="table-scroll"><table class="key-terms-table tabular">
<thead><tr><th>학습 경로</th><th>목표와 대상</th><th>포함 단원</th><th>출발점</th></tr></thead>
<tbody>
<tr><td><strong>① 8주 증명 부트캠프</strong></td><td>판단·추론 규칙·자연연역·귀납·1차 모델·계산 가능성을 Lean 4로 체득</td><td>W01–W08 (8장)</td><td><a href="first-lesson/">첫 수업</a> · <a href="diagnostic/">증명 전 진단 16문항</a></td></tr>
<tr><td><strong>② 핵심 PL 엔지니어 24장 코어</strong></td><td>λ-계산, 타입 안전성·다형성·추론·양방향 검사, 논리 관계, CEK, 의존 타입·NbE·커널</td><td>W01–W04, M2-1–M2-3, M3 전체, M4-1–M4-3·M4-5, M5-1–M5-2·M5-5–M5-6, M6-2–M6-3, M8-1</td><td><a href="guide/">교재 사용법</a> · <a href="bridge/">PL 강의와 함께 읽기</a></td></tr>
<tr><td><strong>③ 프로그램·컴파일러 검증 트랙</strong></td><td>Hoare VCG, 분리 논리, 추상 해석, 전방 시뮬레이션, 번역 검증, 검증 스택 컴파일러</td><td>W01–W03, M2 전체, M3-1, M4-1·M4-4, M6-2, M7 전체, TB-3–TB-6 (20장)</td><td><a href="chapter-m7-1/">M7-1 Hoare 논리</a> · <a href="chapter-tb-6/">TB-6 검증 컴파일러</a></td></tr>
<tr><td><strong>④ 120주 전권 마스터</strong></td><td>본편 43장 + 별책 추가 연습 43권(344문항) + Lean 증명 129+ 전 영역 완주</td><td>전 43장 (W01–TB-6)</td><td><a href="schedule/">120주 학습 계획</a> · <a href="labs/">보충 Lean 실습 6종</a></td></tr>
</tbody></table></div></aside>`;

  const groups = [
    renderGroup(
      english ? 'Part I · M1 Foundations of Proof & Inductive Structure (W01–W08)' : 'Part I · M1 증명의 기초와 귀납 구조 (W01–W08, 8장)',
      english
        ? 'Sets as predicates, relations, structural & derivation induction, natural deduction, Curry–Howard, first-order models, sequent calculus, and computability.'
        : '판단과 규칙, 구조적·유도 귀납, 자연연역, 커리–하워드 대응, 1차 논리 모델, 건전성·완전성·시퀀트 계산, 계산 가능성과 대각화 환원.',
      ['w01', 'w02', 'w03', 'w04', 'w05', 'w06', 'w07', 'w08']
    ),
    renderGroup(
      english ? 'Part II · M2 Untyped λ-Calculus & Operational Semantics (M2-1–M2-4)' : 'Part II · M2 λ-계산과 연산 의미론 (M2-1–M2-4, 4장)',
      english
        ? 'Capture-avoiding substitution, de Bruijn indices, CBV/CBN strategies, small-step vs big-step operational semantics, and coinductive traces.'
        : '자유 변수와 포획 회피 치환, de Bruijn 인덱스와 평가 전략, 작은걸음·큰걸음 연산 의미론, 귀납·공귀납 전이 체계.',
      ['m2-1', 'm2-2', 'm2-3', 'm2-4']
    ),
    renderGroup(
      english ? 'Part II · M3 Type Systems, Polymorphism & Inference (M3-1–M3-6)' : 'Part II · M3 타입 시스템·다형성·타입 추론 (M3-1–M3-6, 6장)',
      english
        ? 'STLC progress & preservation, ADTs & iso-recursive types, System F, Hindley–Milner let-polymorphism, bidirectional checking, subtyping, existentials, and Fω.'
        : '단순 타입 진행·보존, 대수적·재귀 타입, System F, 단일화와 let-다형성, 양방향 타입 검사, 서브타이핑·존재 타입·Fω·모듈.',
      ['m3-1', 'm3-2', 'm3-3', 'm3-4', 'm3-5', 'm3-6']
    ),
    renderGroup(
      english ? 'Part II · M4 Program Equivalence, Logical Relations & Abstract Machines (M4-1–M4-5)' : 'Part II · M4 프로그램 동치·논리적 관계·추상 기계 (M4-1–M4-5, 5장)',
      english
        ? 'Contextual equivalence, Tait logical relations for strong normalization, Reynolds parametricity, bisimulation & step-indexing, CEK machines & CPS/ANF.'
        : '문맥 동치와 합동성, 논리적 관계와 강정규화, 관계적 매개변수성과 공짜 정리, 쌍시뮬레이션과 step-indexing, CEK 기계와 CPS/ANF 변환.',
      ['m4-1', 'm4-2', 'm4-3', 'm4-4', 'm4-5']
    ),
    renderGroup(
      english ? 'Part II · M5 Dependent Type Theory, NbE & Type-Checking Kernels (M5-1–M5-6)' : 'Part II · M5 의존 타입 이론·NbE·형식 커널 (M5-1–M5-6, 6장)',
      english
        ? 'Dependent Π/Σ judgments, identity type & J eliminator, universe hierarchies, propositions-as-types & quotients, NbE, and a small kernel + elaborator.'
        : '상호 의존 문맥과 Π·Σ, 동일성 타입과 J·운반, 우주 계층과 제거자, 명제=타입·증명 무관성·몫, 평가에 의한 정규화(NbE), 신뢰 커널과 정교화.',
      ['m5-1', 'm5-2', 'm5-3', 'm5-4', 'm5-5', 'm5-6']
    ),
    renderGroup(
      english ? 'Part II · M6 Category Theory, Domains & Computational Effects (M6-1–M6-3)' : 'Part II · M6 범주론·표시 의미론·모나드 효과 (M6-1–M6-3, 3장)',
      english
        ? 'Cartesian closed categories & Yoneda, ω-cpo fixed points & denotational adequacy, and Moggi monads & algebraic effect handlers.'
        : '보편 성질·CCC와 STLC 해석, 정보 순서·최소 고정점·표시 의미론, 모나드 법칙과 계산 효과 합성.',
      ['m6-1', 'm6-2', 'm6-3']
    ),
    renderGroup(
      english ? 'Part II · M7 Program Verification & Abstract Interpretation (M7-1–M7-3)' : 'Part II · M7 프로그램 검증·분리 논리·요약 해석 (M7-1–M7-3, 3장)',
      english
        ? 'Hoare triples & weakest-precondition VCG, Separation Logic & the frame rule, Galois connections, widening, and SMT/bounded model checking.'
        : 'Hoare 논리와 최약 사전조건 VCG, 분리 논리와 국소 프레임 규칙, 갈루아 연결·넓히기·자동 검증.',
      ['m7-1', 'm7-2', 'm7-3']
    ),
    renderGroup(
      english ? 'Part II · M8 Substructural Ownership, Concurrency & Information Flow (M8-1–M8-2)' : 'Part II · M8 부분구조 소유권·세션 타입·동시성 (M8-1–M8-2, 2장)',
      english
        ? 'Linear/affine resource threading, ownership/borrowing, dual session types, safety vs liveness, memory consistency, and noninterference.'
        : '약화·축약 제어와 소유권·세션 타입, 안전성·활성·메모리 모델·비간섭 정보 흐름.',
      ['m8-1', 'm8-2']
    ),
    renderGroup(
      english ? 'Part III · Track B Advanced Semantics & Verified Compiler Project (TB-1–TB-6)' : 'Part III · 트랙 B 심화 의미론과 검증 컴파일러 연구 (TB-1–TB-6, 6장)',
      english
        ? 'Kripke step-indexed logical relations, effectful adequacy, forward simulation with stuttering measures, Interaction Trees, translation validation, and a verified optimizing stack compiler.'
        : 'Kripke×step-indexed 논리 관계, 효과 적합성, 정체 척도 전방 시뮬레이션, ITrees 상호작용 의미론, 검증 컴파일 vs 번역 검증, 상수 접기 최적화 검증 컴파일러.',
      ['tb-1', 'tb-2', 'tb-3', 'tb-4', 'tb-5', 'tb-6']
    ),
  ].join('\n');

  return `${pathsCard}\n<div class="course-toc">${groups}</div>\n`;
}

for (const english of [false, true]) {
  currentEnglish = english;
  const ns = english ? 'DeepBookEn' : 'DeepBook';
  const title = english ? 'The Mathematics of Reading Programs' : '프로그램을 읽는 수학';
  await mkdir(join(build, ns), { recursive: true });
  const modules: string[] = [];

  for (const [index, page] of pages.entries()) {
    currentPageId = page.id;
    diagramCounts = new Map<string, number>();

    const source = (english && page.english) || page.source || '';
    const tokens = marked.lexer(source);
    const headingIndex = tokens.findIndex((token) => token.type === 'heading' && token.depth === 1);
    if (headingIndex < 0) throw new Error(`Missing H1: ${page.path}`);
    const [heading] = tokens.splice(headingIndex, 1);
    if (english && !page.english && !Object.hasOwn(supplementalTitles, page.id)) {
      throw new Error(`Missing English navigation title for Korean-only resource: ${page.path}`);
    }
    const titleText =
      english && !page.english
        ? `${supplementalTitles[page.id]} (Korean)`
        : new Parser(marked.defaults).parseInline(heading.tokens ?? [], new TextRenderer());
    if (english) page.titleEn = titleText;
    else page.titleKo = titleText;

    const anchors = new Set<string>();
    marked.walkTokens(tokens, (token) => {
      if (token.type === 'heading') {
        const base = slug(token.text ?? '') || 'section';
        let anchor = base;
        for (let suffix = 2; anchors.has(anchor); suffix++) anchor = `${base}-${suffix}`;
        anchors.add(anchor);
        token.anchor = anchor;
      }
      if (token.type !== 'link' || !token.href || /^[a-z][a-z0-9+.-]*:/i.test(token.href)) return;
      if (token.href.startsWith('#')) {
        token.href = `${page.path}/${token.href}`;
        return;
      }
      const [file, hash] = token.href.split('#', 2);
      const sourcePath = posix.normalize(posix.join(page.folder, file));
      if (bySource.has(sourcePath)) {
        token.href = `${bySource.get(sourcePath)}/${hash ? `#${hash}` : ''}`;
      } else if (/^lean\/PLDeep\/[\w/]+\.lean$/.test(sourcePath)) {
        leanSources.add(sourcePath);
        if (hash) {
          // Link with #declName resolves directly to the static HTML Lean declaration viewer!
          const htmlPath = sourcePath.replace(/\.lean$/, '.html');
          token.href = `${english ? '' : '../'}${htmlPath}#${hash}`;
        } else {
          token.href = `${english ? '' : '../'}${sourcePath}`;
        }
      } else if (/^lean\/(?:PLDeep\/)?[\w/.-]+\.html$/.test(sourcePath)) {
        token.href = `${english ? '' : '../'}${sourcePath}${hash ? `#${hash}` : ''}`;
      } else {
        throw new Error(`${page.path}: unknown relative link ${token.href}`);
      }
    });

    const links: Array<[string, string]> = [];
    if (page.folder === 'content' && chapterIds.includes(page.id)) {
      const mod = page.id.toUpperCase().replace('-', page.id.startsWith('tb') ? '' : '_');
      const leanPrefix = english ? '' : '../';
      links.push([english ? 'Workbook (8 extra problems)' : '별책 추가 연습 (8문항)', `workbook-${page.id}/`]);
      links.push([`Lean 4 · PLDeep.${mod}`, `${leanPrefix}lean/PLDeep/${mod}.html`]);
    } else if (page.folder === 'workbook') {
      const mod = page.id.toUpperCase().replace('-', page.id.startsWith('tb') ? '' : '_');
      const leanPrefix = english ? '' : '../';
      links.push([english ? '← Back to Chapter' : '← 본편 장으로 돌아가기', `chapter-${page.id}/`]);
      links.push([`Lean 4 · PLDeep.Workbook.${mod}`, `${leanPrefix}lean/PLDeep/Workbook/${mod}.html`]);
    }

    const notice =
      english && !page.english ? '<p class="translation-note">This supplementary resource is in Korean.</p>' : '';
    const shortcuts = links.length
      ? `<p class="chapter-shortcuts">${links.map(([label, href]) => `<a href="${href}">${escapeHtml(label)}</a>`).join(' · ')}</p>`
      : '';

    let body = marked.parser(tokens);
    if (page.path.startsWith('chapter-')) {
      body = wrapChapterEndmatter(body, page.id, english);
    }

    if (page.id === 'glossary' || page.id === 'sources') {
      const useEnglish = english && page.id === 'glossary';
      const sectionTitle = page.id === 'glossary' ? (useEnglish ? 'Glossary' : '용어풀이') : '출처와 더 읽기';
      for (const chapter of chapters) {
        const chSrc = (useEnglish ? chapter.english : chapter.source) ?? '';
        const chapterTokens = marked.lexer(chSrc);
        const start = chapterTokens.findIndex((token) => token.type === 'heading' && token.text === sectionTitle);
        if (start < 0) continue;
        const end = chapterTokens.findIndex(
          (token, i) => i > start && token.type === 'heading' && (token.depth ?? 2) <= 2
        );
        const excerpt = chapterTokens.slice(start + 1, end < 0 ? undefined : end);
        // Strip trailing ### 학습 점검 / Check Your Understanding from aggregated sources page
        const checkSub = excerpt.findIndex(
          (token) =>
            token.type === 'heading' &&
            token.depth === 3 &&
            /^(?:학습 점검(?:표)?|Check Your Understanding)$/.test((token.text ?? '').trim())
        );
        const cleanExcerpt = checkSub >= 0 ? excerpt.slice(0, checkSub) : excerpt;
        const chTitle = chapterTokens.find((token) => token.type === 'heading')?.text ?? chapter.id;
        body +=
          `<section lang="${useEnglish ? 'en' : 'ko'}"><h2><a href="` +
          `${english && !useEnglish ? 'ko/' : ''}${chapter.path}/#${slug(sectionTitle)}">` +
          `${escapeHtml(chTitle)}</a></h2>${marked.parser(cleanExcerpt)}</section>`;
      }
    }

    // Notice: omit redundant top shortcuts on chapters that already carry an explicit .lean-meta bar,
    // keeping shortcuts on workbooks!
    const topShortcuts = page.path.startsWith('chapter-') ? '' : shortcuts;
    const fragment = `${ns}-${page.path}.html`;
    await writeFile(
      join(fragments, fragment),
      `${notice}${topShortcuts}<div lang="${english && page.english ? 'en' : 'ko'}">${body}</div>`
    );

    const module = `${ns}.Ch${String(index + 1).padStart(2, '0')}`;
    modules.push(module);
    const doc = [
      'import VersoManual',
      'open Verso.Genre Manual',
      '',
      `#doc (Manual) ${JSON.stringify(titleText)} =>`,
      '%%%',
      `tag := ${JSON.stringify(page.path)}`,
      `file := ${JSON.stringify(page.path)}`,
      '%%%',
      '',
      'DEEPBOOKFRAGMENT',
      '',
    ].join('\n');
    await writeFile(`${join(build, ...module.split('.'))}.lean`, doc);
  }

  await writeFile(join(fragments, `${ns}-home.html`), buildHomeFragment(english, pages));

  const intro = english
    ? 'From mathematical logic and inductive structure to λ-calculi, type inference, dependent kernels, domain theory, separation logic, and verified compilers — 43 chapters, 344 workbook problems, and 129+ machine-checked Lean 4 proofs.'
    : '수리논리와 귀납 구조에서 출발해 λ-계산, 타입 추론·다형성, 논리적 관계, 의존 타입 커널, 표시 의미론, 분리 논리, 검증 컴파일러까지 — 본편 43장, 별책 344문항, 기계 검증된 Lean 4 증명 129개 이상으로 완주한다.';
  const doc = [
    ...modules.map((module) => `import ${module}`),
    '',
    'open Verso.Genre Manual',
    '',
    `#doc (Manual) ${JSON.stringify(title)} =>`,
    '',
    intro,
    '',
    'DEEPBOOKHOMEFRAGMENT',
    '',
    ...modules.map((module) => `{include 1 ${module}}\n`),
  ];
  await writeFile(join(build, `${ns}.lean`), doc.join('\n'));
}

await writeFile(
  join(fragments, 'pages.json'),
  JSON.stringify({
    paths: pages.map((page) => page.path),
    koreanOnly: pages.filter((page) => !page.english).map((page) => page.path),
    lean: [...leanSources],
  })
);
