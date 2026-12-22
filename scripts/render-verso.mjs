#!/usr/bin/env node
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, Parser, TextRenderer } from './vendor/marked.mjs';
import katex from './vendor/katex.cjs';

import { createHash } from "node:crypto";

const scripts = dirname(fileURLToPath(import.meta.url));
const root = dirname(scripts);
const leanSources = new Set();
const escape = value => value.replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const slug = value => value.normalize('NFC').toLowerCase().trim()
  .replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-');

function renderMath(tex, displayMode) {
  try {
    return katex.renderToString(tex, { displayMode, output: 'mathml', trust: false, maxExpand: 500 });
  } catch (error) {
    if (!(error instanceof katex.ParseError)) throw error;
    console.warn(`수식 렌더링 실패: ${tex}`);
    return `<code class="math-fallback">${escape(tex)}</code>`;
  }
}

const leanTokens = /--[^\n]*|\/-[\s\S]*?-\/|"(?:[^"\\]|\\.)*"|#[a-zA-Z]+|[\p{L}\p{N}_'!?]+|[^]/gu;
const leanKeywords = new Set((
  'import namespace end open section variable universe theorem lemma def abbrev example ' +
  'inductive structure class instance where deriving match with let in fun by do if then else ' +
  'forall have show from exact apply intro cases induction rfl simp rw constructor private ' +
  'Prop Type Sort set_option #check #eval #print'
).split(' '));

function highlightLean(source) {
  return Array.from(source.matchAll(leanTokens), ([word]) => {
    const safe = escape(word);
    if (word.startsWith('--') || word.startsWith('/-')) return `<span class="comment">${safe}</span>`;
    if (word.startsWith('"')) return `<span class="string">${safe}</span>`;
    return leanKeywords.has(word) ? `<span class="keyword">${safe}</span>` : safe;
  }).join('');
}

const marked = new Marked({
  renderer: {
    heading({ depth, text, tokens, anchor }) {
      return `<h${depth} id="${escape(anchor ?? slug(text))}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
    },
    code({ text, lang }) {
      const lean = ['lean', 'lean4'].includes(lang?.trim().split(/\s+/)[0]);
      return `<pre><code${lean ? ' class="lean"' : ''}>${lean ? highlightLean(text) : escape(text)}</code></pre>\n`;
    },
    html({ text }) {
      if (/^\s*(?:<a id="[\p{L}\p{N}_-]+">(?:<\/a>)?|<\/a>)\s*$/u.test(text)) return text;
      return /^\s*<!--[^]*?-->\s*$/.test(text) ? '' : escape(text);
    },
    link({ href, title, tokens }) {
      const label = this.parser.parseInline(tokens);
      if (/^[\w+.-]+:/.test(href) && !/^(https?|mailto):/i.test(href)) return label;
      const tooltip = title ? ` title="${escape(title)}"` : '';
      return `<a href="${escape(href)}"${tooltip}>${label}</a>`;
    },
  },
  extensions: [
    {
      name: 'blockMath', level: 'block',
      start(source) { return source.search(/^ {0,3}\$\$/m); },
      tokenizer(source) {
        const match = /^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/.exec(source);
        if (match) return { type: 'blockMath', raw: match[0], tex: match[1].trim() };
      },
      renderer(token) { return `<div class="display-math">${renderMath(token.tex, true)}</div>\n`; },
    },
    {
      name: 'inlineMath', level: 'inline',
      start(source) { return source.indexOf('$'); },
      tokenizer(source) {
        const match = /^\$(?![\s$])((?:\\[^\n]|[^$\\\n])+?)\$/.exec(source);
        if (match && !/\s$/.test(match[1])) return { type: 'inlineMath', raw: match[0], tex: match[1] };
      },
      renderer(token) { return renderMath(token.tex, false); },
    },
    {
      name: 'solution', level: 'block', childTokens: ['summary', 'body'],
      start(source) { return source.search(/^ {0,3}<details(?: open)?>/m); },
      tokenizer(source) {
        const match = /^ {0,3}<details( open)?>\s*<summary>([^]*?)<\/summary>([^]*?)<\/details>[ \t]*(?:\n|$)/i.exec(source);
        if (!match) return;
        return {
          type: 'solution', raw: match[0], open: Boolean(match[1]),
          summary: this.lexer.inlineTokens(match[2].trim()),
          body: this.lexer.blockTokens(match[3].trim()),
        };
      },
      renderer(token) {
        return `<details${token.open ? ' open' : ''}><summary>${this.parser.parseInline(token.summary)}</summary>` +
          `${this.parser.parse(token.body)}</details>\n`;
      },
    },
  ],
});

const chapterIds = (await readFile(join(root, 'study/weeks'), 'utf8')).trim()
  .split('\n').map(row => row.split('|')[0]);
async function readSkills(file) {
  return new Map((await readFile(join(root, 'study', file), 'utf8')).trim()
    .split('\n').map(row => {
      const [id, ...items] = row.split('|');
      return [id, items];
    }));
}
const skills = await readSkills('skills.tsv');
const englishSkills = await readSkills('skills.en.tsv');
const chapters = chapterIds.map(id => ({ id, folder: 'content', path: 'chapter-' + id }));
const pages = [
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
  ...chapterIds.map(id => ({ id, folder: 'workbook', path: 'workbook-' + id })),
];
const bySource = new Map(pages.map(page => [page.folder + '/' + page.id + '.md', page.path]));
const supplementalTitles = {
  labs: 'Supplementary Lean labs',
  schedule: '120-week study plan',
  diagnostic: 'Readiness quiz',
  bridge: 'Reading alongside the PL lectures',
  _sample: 'Sample chapter',
  sources: 'Sources and further reading',
};
const manifest = JSON.parse(await readFile(join(root, 'translations/manifest.json'), 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const koreanTextExceptions = {
  // List exact code lines and proper names here only when they must stay in Korean.
  codeLines: [],
  properNames: [],
};

function checkEnglish(source, file) {
  let glossary = false;
  let fence = false;
  for (const [index, line] of source.split('\n').entries()) {
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      fence = !fence;
      glossary = false;
      continue;
    }
    if (!fence && /^\|\s*Korean\s*\|\s*English\s*\|\s*Meaning\s*\|$/.test(trimmed)) glossary = true;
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
const build = join(root, 'verso');
const fragments = join(build, '.fragments');
await mkdir(fragments, { recursive: true });

for (const page of pages) {
  page.source = await readFile(join(root, page.folder, page.id + '.md'), 'utf8');
  const file = page.folder + '/' + page.id + '.md';
  const translation = manifest[file];
  if (!translation) {
    if (page.path.startsWith('chapter-') || page.folder === 'workbook') {
      throw new Error('Missing required English translation: ' + file);
    }
    continue;
  }
  if (digest(page.source) !== translation.ko) throw new Error('Source translation drift: ' + file);
  page.english = await readFile(join(root, 'translations/en', file), 'utf8');
  if (digest(page.english) !== translation.en) throw new Error('English translation drift: ' + file);
  checkEnglish(page.english, file);
  delete manifest[file];
}
if (Object.keys(manifest).length) throw new Error('Unknown sources: ' + Object.keys(manifest));

for (const english of [false, true]) {
  const ns = english ? 'DeepBookEn' : 'DeepBook';
  const title = english ? 'The Mathematics of Reading Programs' : '프로그램을 읽는 수학';
  await mkdir(join(build, ns), { recursive: true });
  const modules = [];
  for (const [index, page] of pages.entries()) {
    const source = english && page.english || page.source;
    const tokens = marked.lexer(source);
    const headingIndex = tokens.findIndex(token => token.type === 'heading' && token.depth === 1);
    if (headingIndex < 0) throw new Error('Missing H1: ' + page.path);
    const [heading] = tokens.splice(headingIndex, 1);
    if (english && !page.english && !Object.hasOwn(supplementalTitles, page.id)) {
      throw new Error('Missing English navigation title for Korean-only resource: ' + page.path);
    }
    const titleText = english && !page.english
      ? supplementalTitles[page.id] + ' (Korean)'
      : new Parser(marked.defaults).parseInline(heading.tokens, new TextRenderer());
    const anchors = new Set();
    marked.walkTokens(tokens, token => {
      if (token.type === 'heading') {
        const base = slug(token.text) || 'section';
        let anchor = base;
        for (let suffix = 2; anchors.has(anchor); suffix++) anchor = base + '-' + suffix;
        anchors.add(anchor);
        token.anchor = anchor;
      }
      if (token.type !== 'link' || /^[a-z][a-z0-9+.-]*:/i.test(token.href)) return;
      if (token.href.startsWith('#')) {
        token.href = page.path + '/' + token.href;
        return;
      }
      const [file, hash] = token.href.split('#', 2);
      const sourcePath = posix.normalize(posix.join(page.folder, file));
      if (bySource.has(sourcePath)) token.href = bySource.get(sourcePath) + '/' + (hash ? '#' + hash : '');
      else if (/^lean\/PLDeep\/[\w/]+\.lean$/.test(sourcePath)) {
        leanSources.add(sourcePath);
        token.href = (english ? '' : '../') + sourcePath;
      } else throw new Error(page.path + ': unknown relative link ' + token.href);
    });
    const links = [];
    if (page.folder === 'content' && chapterIds.includes(page.id)) {
      links.push([english ? 'Workbook' : '추가 연습', 'workbook-' + page.id + '/']);
    } else if (page.folder === 'workbook') {
      links.push([english ? 'Chapter' : '본편', 'chapter-' + page.id + '/']);
    }
    const notice = english && !page.english
      ? '<p class="translation-note">This supplementary resource is in Korean.</p>'
      : '';
    const shortcuts = links.map(([label, href]) => '<p><a href="' + href + '">' + label + '</a></p>').join('');
    let body = marked.parser(tokens);
    if (page.path.startsWith('chapter-')) {
      const defaults = english ? ['Define key concepts', 'Reconstruct a proof', 'Formalize in Lean', 'Compare with a source']
        : ['핵심 개념 정의', '대표 증명 재구성', 'Lean 형식화', '원전과 비교'];
      const labels = (english ? englishSkills : skills).get(page.id) ?? defaults;
      const checks = labels.map((label, index) =>
        '<p><label><input type="checkbox" data-study-check="' + page.id + '-' + index + '"> ' +
        escape(label) + '</label></p>').join('');
      body += '<details class="study"><summary>' + (english ? 'Study progress' : '학습 기록') + '</summary>' + checks +
        '<label>' + (english ? 'Notes' : '메모') + '<textarea rows="3" data-study-check="' +
        page.id + '-notes"></textarea></label></details>';
    }
    if (page.id === 'glossary' || page.id === 'sources') {
      const useEnglish = english && page.id === 'glossary';
      const sectionTitle = page.id === 'glossary' ? (useEnglish ? 'Glossary' : '용어풀이') : '출처와 더 읽기';
      for (const chapter of chapters) {
        const chapterTokens = marked.lexer(useEnglish ? chapter.english : chapter.source);
        const start = chapterTokens.findIndex(token => token.type === 'heading' && token.text === sectionTitle);
        if (start < 0) continue;
        const end = chapterTokens.findIndex((token, i) =>
          i > start && token.type === 'heading' && token.depth <= 2);
        const excerpt = chapterTokens.slice(start + 1, end < 0 ? undefined : end);
        body += '<section lang="' + (useEnglish ? 'en' : 'ko') + '"><h2><a href="' +
          (english && !useEnglish ? 'ko/' : '') + chapter.path + '/#' + slug(sectionTitle) + '">' +
          escape(chapterTokens.find(token => token.type === 'heading').text) +
          '</a></h2>' + marked.parser(excerpt) + '</section>';
      }
    }
    const fragment = ns + '-' + page.path + '.html';
    await writeFile(join(fragments, fragment), notice + shortcuts +
      '<div lang="' + (english && page.english ? 'en' : 'ko') + '">' + body + '</div>');
    const module = ns + '.Ch' + String(index + 1).padStart(2, '0');
    modules.push(module);
    const doc = [
      'import VersoManual', 'open Verso.Genre Manual', '',
      '#doc (Manual) ' + JSON.stringify(titleText) + ' =>',
      '%%%', 'tag := ' + JSON.stringify(page.path), 'file := ' + JSON.stringify(page.path), '%%%', '',
      'DEEPBOOKFRAGMENT', '',
    ].join('\n');
    await writeFile(join(build, ...module.split('.')) + '.lean', doc);
  }
  const intro = english
    ? 'Read the rules of programming languages and check their consequences in Lean.'
    : '수리논리에서 시작해 프로그램의 의미와 타입을 정의하고, 정리와 반례를 Lean으로 확인한다.';
  const doc = [...modules.map(module => 'import ' + module), '',
    'open Verso.Genre Manual', '',
    '#doc (Manual) ' + JSON.stringify(title) + ' =>', '',
    intro, '', ...modules.map(module => '{include 1 ' + module + '}\n')];
  await writeFile(join(build, ns + '.lean'), doc.join('\n'));
}
await writeFile(join(fragments, 'pages.json'), JSON.stringify({
  paths: pages.map(page => page.path),
  koreanOnly: pages.filter(page => !page.english).map(page => page.path),
  lean: [...leanSources],
}));
