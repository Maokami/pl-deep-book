// Full TypeScript reader UX suite for pl-deep-book:
// - 4-color highlights & fuzzy-relocating personal notes (supporting BOTH native <math> MathML AND .katex!)
// - Persistent study progress checkboxes & chapter notes (data-study-check)
// - ⌘K / Ctrl+K command palette across 43 chapters + 43 workbooks + glossary + Lean declarations + personal notes
// - 3-mode dark theme (system / light / dark) unified on html[data-textbook-dark]
// - 3-column @container main .context-lane right-rail TOC + left TOC deduplication + cover resume chip
// - Cross-reference (xref-index.json) hover previews
// - Right-gutter .passage-actions paragraph toolbar
// - PDF download menu (full book + Part I/II/III volumes) + Print with solutions option

const UNIT_PATH_RE =
  /^(?:ko\/)?(?:chapter-(?:w0[1-8]|m2-[1-4]|m3-[1-6]|m4-[1-5]|m5-[1-6]|m[67]-[1-3]|m8-[12]|tb-[1-6])|workbook-(?:w0[1-8]|m2-[1-4]|m3-[1-6]|m4-[1-5]|m5-[1-6]|m[67]-[1-3]|m8-[12]|tb-[1-6])|guide|first-lesson|labs|schedule|diagnostic|bridge|sample)\/$/;

const CHAPTER_ORDER = [
  'w01', 'w02', 'w03', 'w04', 'w05', 'w06', 'w07', 'w08',
  'm2-1', 'm2-2', 'm2-3', 'm2-4',
  'm3-1', 'm3-2', 'm3-3', 'm3-4', 'm3-5', 'm3-6',
  'm4-1', 'm4-2', 'm4-3', 'm4-4', 'm4-5',
  'm5-1', 'm5-2', 'm5-3', 'm5-4', 'm5-5', 'm5-6',
  'm6-1', 'm6-2', 'm6-3',
  'm7-1', 'm7-2', 'm7-3',
  'm8-1', 'm8-2',
  'tb-1', 'tb-2', 'tb-3', 'tb-4', 'tb-5', 'tb-6',
];

function unitOrderIndex(unitPath: string): number {
  const clean = unitPath.replace(/^ko\//, '').replace(/\/$/, '');
  if (clean.startsWith('chapter-')) {
    const idx = CHAPTER_ORDER.indexOf(clean.slice('chapter-'.length));
    return idx >= 0 ? idx : 500;
  }
  if (clean.startsWith('workbook-')) {
    const idx = CHAPTER_ORDER.indexOf(clean.slice('workbook-'.length));
    return idx >= 0 ? 100 + idx : 600;
  }
  return 200;
}

function formatDeepUnitId(id: string): string {
  return id.toUpperCase();
}

function sharedSiteRoot(): URL {
  const base = new URL('.', document.baseURI);
  if (base.pathname.endsWith('/ko/')) {
    base.pathname = base.pathname.slice(0, -3);
  }
  return base;
}

function resolveBookId(): string {
  const raw =
    document.documentElement.dataset.bookId ||
    document.querySelector<HTMLElement>('main')?.dataset.bookId ||
    'pl-deep-book';
  return raw.trim() || 'pl-deep-book';
}

// 1. Preserve pl-deep-book's per-chapter study progress checkboxes & freeform notes.
(() => {
  for (const entry of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'input[data-study-check], textarea[data-study-check]'
  )) {
    const checkId = entry.dataset.studyCheck;
    if (!checkId) continue;
    const key = `pl-deep-book-progress-${checkId}`;
    try {
      if (entry instanceof HTMLInputElement && entry.type === 'checkbox') {
        entry.checked = localStorage.getItem(key) === 'true';
      } else {
        entry.value = localStorage.getItem(key) || '';
      }
    } catch {
      // Ignore storage read failures.
    }
    entry.addEventListener('input', () => {
      try {
        const val = entry instanceof HTMLInputElement && entry.type === 'checkbox' ? String(entry.checked) : entry.value;
        localStorage.setItem(key, val);
      } catch {
        // Ignore storage write failures.
      }
    });
  }
})();

// 2. Personal 4-color highlights & fuzzy-relocating notes (MathML + KaTeX aware).
(() => {
  type HighlightColor = 'amber' | 'mint' | 'sky' | 'rose';

  interface AnnotationItem {
    id: string;
    unitPath: string;
    passageId: string;
    order: number;
    section: string;
    sectionId: string;
    startOffset: number;
    endOffset: number;
    exactQuote: string;
    prefix: string;
    suffix: string;
    color: HighlightColor | null;
    note: string;
    createdAt: string;
    updatedAt: string;
  }

  interface ProjectedPart {
    node: Node;
    math: boolean;
    start: number;
    end: number;
  }

  interface Projection {
    text: string;
    parts: ProjectedPart[];
  }

  interface MatchLocation {
    block: HTMLElement | null;
    start?: number;
    end?: number;
    score?: number;
    changed?: boolean;
  }

  const main = document.querySelector<HTMLElement>('main');
  if (!main?.querySelector('.edition-switch')) return;
  const mainEl = main;
  const ko = document.documentElement.lang === 'ko';
  const t = (en: string, kr: string): string => (ko ? kr : en);
  const slug = mainEl.querySelector<HTMLElement>('.study')?.dataset.slug || mainEl.dataset.pageSlug || '';
  const unitPath = slug ? `${ko ? 'ko/' : ''}${slug}/` : '';
  const bookId = resolveBookId();
  const legacyKey = 'pl-deep-reader:annotations:v1';
  const key = `${bookId}:annotations:v1`;

  const colors = new Map<HighlightColor, string>([
    ['amber', t('Amber', '노랑')],
    ['mint', t('Mint', '초록')],
    ['sky', t('Sky', '파랑')],
    ['rose', t('Rose', '분홍')],
  ]);
  const name = t('Highlights & notes', '하이라이트·메모');
  const closeLabel = t('Close', '닫기');
  const noteLabel = t('Note', '메모');
  const missingLabel = t('Source changed', '원문 변경됨');
  const blocks = [...mainEl.querySelectorAll<HTMLElement>('[data-passage][id]')];
  const excluded =
    'button,input,select,textarea,script,style,[contenteditable],.lean-lab,.monaco-editor,.cm-editor,.study,.reader-notes,.pl-note-badge,.permalink-widget,a[href^="#"].anchor,[data-current-passage]';

  function make<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    textContent = '',
    className = ''
  ): HTMLElementTagNameMap[K] {
    return Object.assign(document.createElement(tag), { textContent, className });
  }

  function makeBtn(label: string, action: (event: MouseEvent) => void, className = ''): HTMLButtonElement {
    return Object.assign(make('button', label, className), { type: 'button' as const, onclick: action });
  }

  function makeDialog(label: string, className: string): HTMLDialogElement {
    const node = make('dialog', '', className);
    node.setAttribute('aria-label', label);
    document.body.append(node);
    return node;
  }

  function openModal(node: HTMLDialogElement, trigger?: HTMLElement | null): void {
    if (node.open) return;
    document.dispatchEvent(new Event('reader-dismiss'));
    node.showModal();
    node.addEventListener(
      'close',
      () => {
        if (
          !document.querySelector('dialog[open]') &&
          document.activeElement === document.body &&
          trigger?.getClientRects().length
        ) {
          trigger.focus({ preventScroll: true });
        }
      },
      { once: true }
    );
  }

  const status = make('div', '', 'pl-annotations-status');
  status.setAttribute('role', 'status');
  const toolbar = make('div', '', 'pl-highlight-toolbar');
  toolbar.hidden = true;
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', name);
  toolbar.setAttribute('aria-keyshortcuts', 'Alt+H');
  document.body.append(toolbar, status);
  const drawer = makeDialog(name, 'pl-annotation-dialog pl-annotation-drawer');
  const editor = makeDialog(noteLabel, 'pl-annotation-dialog pl-note-editor');

  let launch: HTMLButtonElement | undefined;
  let selection: AnnotationItem[] | null = null;
  let selected: HTMLElement | null = null;
  let positionFrame = 0;
  const count = make('span', '', 'pl-annotations-count');
  const locations = new Map<string, MatchLocation>();

  function unpack(payload: unknown): AnnotationItem[] {
    const data = payload as { version?: unknown; items?: unknown[] } | null;
    if (data?.version !== 1 || !Array.isArray(data.items)) throw new Error('Invalid backup');
    return data.items.map((raw) => {
      const item = raw as Record<string, unknown> | null;
      const strings = [
        'id',
        'unitPath',
        'passageId',
        'exactQuote',
        'prefix',
        'suffix',
        'note',
        'createdAt',
        'updatedAt',
      ] as const;
      if (
        !item ||
        !strings.every((field) => typeof item[field] === 'string') ||
        !/^[a-zA-Z0-9_-]{1,128}$/.test(item.id as string) ||
        !UNIT_PATH_RE.test(item.unitPath as string) ||
        !(item.passageId as string) ||
        !(item.exactQuote as string) ||
        !(item.color === null || colors.has(item.color as HighlightColor)) ||
        !(item.color || item.note) ||
        !Number.isFinite(Date.parse(item.createdAt as string)) ||
        !Number.isFinite(Date.parse(item.updatedAt as string)) ||
        typeof item.startOffset !== 'number' ||
        !Number.isSafeInteger(item.startOffset) ||
        item.startOffset < 0 ||
        item.endOffset !== item.startOffset + (item.exactQuote as string).length
      ) {
        throw new Error('Invalid annotation');
      }
      return {
        id: item.id as string,
        unitPath: item.unitPath as string,
        passageId: item.passageId as string,
        startOffset: item.startOffset,
        endOffset: item.endOffset as number,
        exactQuote: item.exactQuote as string,
        prefix: item.prefix as string,
        suffix: item.suffix as string,
        color: (item.color as HighlightColor | null) ?? null,
        note: item.note as string,
        createdAt: item.createdAt as string,
        updatedAt: item.updatedAt as string,
        order:
          typeof item.order === 'number' && Number.isSafeInteger(item.order) && item.order >= 0
            ? item.order
            : Number.MAX_SAFE_INTEGER,
        section: typeof item.section === 'string' ? item.section : '',
        sectionId: typeof item.sectionId === 'string' ? item.sectionId : '',
      };
    });
  }

  function readItems(): AnnotationItem[] {
    const value =
      localStorage.getItem(key) ?? (bookId === 'pl-deep-book' ? localStorage.getItem(legacyKey) : null);
    return value === null ? [] : unpack(JSON.parse(value));
  }

  function notify(msg: string): void {
    status.textContent = msg;
  }

  let items: AnnotationItem[] = [];
  try {
    items = readItems();
  } catch {
    notify(t('Personal annotations could not be read.', '개인 주석을 읽을 수 없습니다.'));
  }

  function updateItems(
    change: (prev: AnnotationItem[]) => AnnotationItem[] | null,
    feedback: (msg: string) => void = notify
  ): boolean {
    try {
      const next = change(readItems());
      if (next === null) {
        feedback(t('This annotation was deleted in another tab.', '다른 탭에서 이 주석을 삭제했습니다.'));
        return false;
      }
      localStorage.setItem(key, JSON.stringify({ version: 1, items: next }));
      items = next;
    } catch {
      feedback(
        t('Could not save on this device. Check available storage.', '기기에 저장할 수 없습니다. 저장 공간을 확인해 주세요.')
      );
      return false;
    }
    notify('');
    refresh();
    return true;
  }

  window.addEventListener('storage', (event) => {
    if (event.storageArea !== localStorage || (event.key !== key && event.key !== null)) return;
    try {
      items = readItems();
      refresh();
    } catch {
      notify(t('Personal annotations could not be synced.', '개인 주석을 동기화할 수 없습니다.'));
    }
  });

  // Supports BOTH native <math> MathML AND .katex / .math.inline / .math.display atoms!
  function isAtomicMath(node: Node): node is Element {
    return (
      node.nodeType === Node.ELEMENT_NODE &&
      (node as Element).matches('math, .katex, .math.inline, .math.display')
    );
  }

  function projection(block: HTMLElement): Projection {
    let text = '';
    const parts: ProjectedPart[] = [];
    function visit(node: Node): void {
      const math = isAtomicMath(node);
      if (node.nodeType === Node.TEXT_NODE || math) {
        const tex = math
          ? ((node as Element).querySelector('annotation')?.textContent ?? node.textContent ?? '')
          : '';
        const value = math ? `$${tex}$` : (node.textContent ?? '');
        if (value) parts.push({ node, math, start: text.length, end: text.length + value.length });
        text += value;
      } else if (
        node.nodeType === Node.ELEMENT_NODE &&
        !(node as Element).matches(excluded) &&
        (node === block || !(node as Element).matches('[data-passage]'))
      ) {
        node.childNodes.forEach(visit);
      }
    }
    visit(block);
    return { text, parts };
  }

  function makeAnchor(
    block: HTMLElement,
    text: string,
    start: number | undefined,
    end: number | undefined
  ): AnnotationItem | null {
    if (start === undefined || end === undefined || !text.slice(start, end).trim() || !UNIT_PATH_RE.test(unitPath)) {
      return null;
    }
    const now = new Date().toISOString();
    const sectionEl = block.closest('section');
    const heading = sectionEl?.querySelector<HTMLElement>(
      ':scope > :is(h2,h3,h4,h5,h6), :scope > header :is(h2,h3,h4,h5,h6)'
    );
    return {
      id: crypto.randomUUID(),
      unitPath,
      passageId: block.id,
      order: blocks.indexOf(block),
      section: heading?.textContent?.replace(/🔗/g, '').trim() || '',
      sectionId: heading?.id || '',
      startOffset: start,
      endOffset: end,
      exactQuote: text.slice(start, end),
      prefix: text.slice(Math.max(0, start - 48), start),
      suffix: text.slice(end, end + 48),
      color: null,
      note: '',
      createdAt: now,
      updatedAt: now,
    };
  }

  function selectionAnchor(range: Range, block: HTMLElement): AnnotationItem | null {
    const { text, parts } = projection(block);
    let start: number | undefined;
    let end: number | undefined;
    for (const part of parts) {
      if (!range.intersectsNode(part.node)) continue;
      const from = part.node === range.startContainer && !part.math ? part.start + range.startOffset : part.start;
      const to = part.node === range.endContainer && !part.math ? part.start + range.endOffset : part.end;
      if (from === to) continue;
      start ??= from;
      end = to;
    }
    return makeAnchor(block, text, start, end);
  }

  function findPassage(id: string): HTMLElement | null {
    const target = document.getElementById(id);
    const current = target?.dataset.currentPassage;
    return (current ? document.getElementById(current) : target)?.closest<HTMLElement>('[data-passage]') ?? null;
  }

  function findMatches(
    item: AnnotationItem,
    block: HTMLElement,
    project: (b: HTMLElement) => Projection
  ): Array<{ block: HTMLElement; start: number; end: number; score: number }> {
    const { text } = project(block);
    const quote = item.exactQuote;
    const candidates: Array<{ block: HTMLElement; start: number; end: number; score: number }> = [];
    for (let index = text.indexOf(quote); index !== -1; index = text.indexOf(quote, index + 1)) {
      const before = text.slice(Math.max(0, index - item.prefix.length), index);
      const after = text.slice(index + quote.length, index + quote.length + item.suffix.length);
      let score = 0;
      while (score < before.length && before.at(-1 - score) === item.prefix.at(-1 - score)) score++;
      for (let i = 0; i < after.length && after[i] === item.suffix[i]; i++) score++;
      candidates.push({ block, start: index, end: index + quote.length, score });
    }
    return candidates;
  }

  const minimumQuoteLength = 8;
  const minimumContextScore = 12;

  function resolve(item: AnnotationItem, project: (b: HTMLElement) => Projection): MatchLocation {
    const target = findPassage(item.passageId);
    const local = target ? findMatches(item, target, project) : [];
    const exact = local.find(
      (match) => match.start === item.startOffset && match.score === item.prefix.length + item.suffix.length
    );
    if (exact) return exact;
    if (item.exactQuote.trim().length >= minimumQuoteLength) {
      const elsewhere = blocks
        .filter((block) => block !== target)
        .flatMap((block) => findMatches(item, block, project));
      const all = [...local, ...elsewhere].sort((a, b) => b.score - a.score);
      const winner = all[0]?.score !== all[1]?.score ? all[0] : null;
      if (winner && winner.score >= minimumContextScore) return winner;
    }
    return { block: target, changed: true };
  }

  function sameRange(rows: AnnotationItem[], candidate: AnnotationItem): AnnotationItem | undefined {
    return rows.find((row) => {
      if (row.unitPath !== candidate.unitPath || row.exactQuote !== candidate.exactQuote) return false;
      const match = resolve(row, projection);
      return (
        !match.changed &&
        match.block?.id === candidate.passageId &&
        match.start === candidate.startOffset &&
        match.end === candidate.endOffset
      );
    });
  }

  function saveSelection(
    rows: AnnotationItem[],
    candidate: AnnotationItem,
    changes: Partial<Pick<AnnotationItem, 'color' | 'note'>>
  ): AnnotationItem[] {
    const item = sameRange(rows, candidate) || candidate;
    return [...rows.filter((row) => row.id !== item.id), { ...item, ...changes, updatedAt: new Date().toISOString() }];
  }

  function wrapMark(node: Node, item: AnnotationItem): void {
    if (!node.parentNode) return;
    const el = make('mark', '', 'pl-user-highlight');
    el.dataset.hlId = item.id;
    if (item.color) el.dataset.hlColor = item.color;
    node.parentNode.insertBefore(el, node);
    el.append(node);
  }

  function paint(
    ranges: Array<{ start: number; end: number; item: AnnotationItem }>,
    parts: ProjectedPart[]
  ): void {
    for (const { node, math, start, end } of parts) {
      const overlaps = ranges.filter((r) => r.start < end && r.end > start);
      if (!overlaps.length) continue;
      if (math) {
        for (const { item } of overlaps) wrapMark(node, item);
        continue;
      }
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const boundaries = [
        ...new Set([
          start,
          end,
          ...overlaps.flatMap((r) => [Math.max(start, r.start), Math.min(end, r.end)]),
        ]),
      ].sort((a, b) => a - b);
      let textNode: Text | null = node as Text;
      for (let i = 1; i < boundaries.length; i++) {
        if (!textNode) break;
        const from = boundaries[i - 1];
        const to = boundaries[i];
        const tail: Text | null = to < end ? textNode.splitText(to - from) : null;
        for (const r of overlaps) {
          if (r.start <= from && r.end >= to) wrapMark(textNode, r.item);
        }
        textNode = tail;
      }
    }
  }

  const rail = make('aside', '', 'pl-note-rail');
  rail.setAttribute('aria-label', t('Personal notes in view', '읽는 곳의 개인 메모'));

  function updateRail(): void {
    positionFrame = 0;
    if (!rail.isConnected || !rail.parentElement?.getClientRects().length || rail.contains(document.activeElement)) {
      return;
    }
    const visible = items.filter((item) => {
      const block = locations.get(item.id)?.block;
      if (!item.note || !block?.getClientRects().length) return false;
      const rect = block.getBoundingClientRect();
      return rect.bottom > 64 && rect.top < innerHeight;
    });
    const signature = JSON.stringify(visible.map((item) => [item.id, item.note]));
    if (rail.dataset.visible === signature) return;
    rail.dataset.visible = signature;
    rail.replaceChildren(
      ...visible.map((item) => {
        const card = make('article', '', 'pl-note-card');
        card.append(
          make('p', item.note),
          makeBtn(t('Edit note', '메모 편집'), (event) => editNote(item, event.currentTarget as HTMLElement))
        );
        return card;
      })
    );
  }

  function scheduleRail(): void {
    if (!positionFrame) positionFrame = requestAnimationFrame(updateRail);
  }

  addEventListener('scroll', scheduleRail, { passive: true });
  addEventListener('resize', scheduleRail, { passive: true });
  document.addEventListener('toggle', scheduleRail, true);

  function colorButtons(
    chosen: HighlightColor | null,
    onSelect: (color: HighlightColor) => void
  ): HTMLElement {
    const group = make('div', '', 'pl-highlight-colors');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', t('Highlight color', '형광펜 색상'));
    for (const [color, label] of colors) {
      const control = makeBtn(label, () => onSelect(color));
      control.dataset.hlColor = color;
      control.setAttribute('aria-pressed', String(color === chosen));
      group.append(control);
    }
    return group;
  }

  function editNote(item: AnnotationItem, trigger?: HTMLElement | null, extra: AnnotationItem[] = []): void {
    if (trigger?.matches('[data-passage]')) trigger.tabIndex = -1;
    const existing = items.some((row) => row.id === item.id);
    let color = item.color;
    const title = make('h2', t('Personal note', '개인 메모'));
    const quote = make('blockquote', [item.exactQuote, ...extra.map((row) => row.exactQuote)].join('\n'));
    const field = make('textarea');
    field.value = item.note;
    field.rows = 5;
    field.maxLength = 20000;
    field.setAttribute('aria-label', noteLabel);
    field.autofocus = true;
    const msg = make('p', '', 'pl-annotation-message');
    msg.setAttribute('role', 'status');
    const feedback = (text: string): void => {
      msg.textContent = text;
    };
    const actions = make('div', '', 'pl-annotation-actions');
    const swatches = make('div');
    function chooseColor(chosen: HighlightColor): void {
      color = chosen;
      swatches.replaceChildren(colorButtons(color, chooseColor));
    }
    swatches.replaceChildren(colorButtons(color, chooseColor));
    const commit = makeBtn(t('Save', '저장'), () => {
      const note = field.value.trim();
      if (!color && !note) {
        feedback(t('Enter a note first.', '메모를 입력해 주세요.'));
        return;
      }
      if (
        updateItems((previous) => {
          const changes = { color, note };
          let next: AnnotationItem[];
          if (existing) {
            if (!previous.some((row) => row.id === item.id)) return null;
            next = previous.map((row) =>
              row.id === item.id ? { ...row, ...changes, updatedAt: new Date().toISOString() } : row
            );
          } else {
            next = saveSelection(previous, item, changes);
          }
          return extra.reduce((rows, row) => saveSelection(rows, row, { color: color || 'amber' }), next);
        }, feedback)
      ) {
        editor.close();
      }
    });
    actions.append(commit, makeBtn(closeLabel, () => editor.close()));
    if (existing) {
      actions.append(
        makeBtn(t('Delete', '삭제'), () => {
          if (updateItems((previous) => previous.filter((row) => row.id !== item.id), feedback)) {
            editor.close();
          }
        })
      );
    }
    editor.replaceChildren(title, quote, field, swatches, msg, actions);
    openModal(editor, trigger);
  }

  function ordered(): AnnotationItem[] {
    return [...items].sort(
      (a, b) =>
        unitOrderIndex(a.unitPath) - unitOrderIndex(b.unitPath) ||
        a.unitPath.localeCompare(b.unitPath) ||
        a.order - b.order ||
        a.startOffset - b.startOffset
    );
  }

  function itemLink(item: AnnotationItem, navigate = false): string {
    const url = new URL(`${item.unitPath}index.html`, sharedSiteRoot());
    const match = locations.get(item.id);
    url.hash = match?.block?.id || (match?.changed && item.sectionId) || item.passageId;
    if (navigate) url.searchParams.set('annotation', item.id);
    return url.href;
  }

  function goToItem(item: AnnotationItem): void {
    if (item.unitPath !== unitPath) {
      location.href = itemLink(item, true);
      return;
    }
    const match = locations.get(item.id);
    const block =
      match?.block ||
      (item.sectionId ? document.getElementById(item.sectionId) : null) ||
      mainEl.querySelector('h1') ||
      mainEl;
    if (match?.changed) notify(missingLabel);
    for (let el: HTMLElement | null = block; el; el = el.parentElement) {
      if (el instanceof HTMLDetailsElement) el.open = true;
    }
    history.replaceState(history.state, '', itemLink(item));
    const highlights = [...block.querySelectorAll<HTMLElement>('.pl-user-highlight')].filter(
      (el) => el.dataset.hlId === item.id
    );
    const target = highlights[0] || block;
    target.scrollIntoView({ block: 'center' });
    block.tabIndex = -1;
    block.focus({ preventScroll: true });
    for (const el of highlights.length ? highlights : [block]) {
      el.classList.remove('pl-annotation-flash');
      requestAnimationFrame(() => el.classList.add('pl-annotation-flash'));
    }
  }

  function downloadFile(filename: string, content: string, type: string): void {
    const href = URL.createObjectURL(new Blob([content], { type }));
    const a = Object.assign(make('a'), { href, download: filename });
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  function exportMarkdown(): string {
    let curUnit = '';
    let curSection: string | null = null;
    const chunks = [`# ${name}`];
    const esc = (s: string): string => s.replace(/[\\`*_{}[\]<>#+.!|]/g, '\\$&');
    for (const item of ordered()) {
      if (curUnit !== item.unitPath) {
        curUnit = item.unitPath;
        curSection = null;
        chunks.push(`## ${curUnit.replace(/\/$/, '')}`);
      }
      if (item.section && curSection !== item.section) {
        curSection = item.section;
        chunks.push(`### ${esc(curSection)}`);
      }
      chunks.push(
        item.exactQuote
          .split('\n')
          .map((line) => `> ${esc(line)}`)
          .join('\n')
      );
      if (item.note) chunks.push(esc(item.note));
      chunks.push(`[${t('Open passage', '문단 열기')}](<${itemLink(item)}>)`);
    }
    return `${chunks.join('\n\n')}\n`;
  }

  const filters = make('div', '', 'pl-annotation-actions');
  const searchInput = make('input');
  searchInput.type = 'search';
  searchInput.placeholder = t('Search notes and quotes', '메모와 인용문 검색');
  searchInput.setAttribute('aria-label', searchInput.placeholder);
  const colorFilter = make('select');
  const noteFilter = make('select');
  function fillOptions(sel: HTMLSelectElement, label: string, rows: Array<[string, string]>): void {
    sel.setAttribute('aria-label', label);
    sel.append(...rows.map(([val, text]) => Object.assign(make('option', text), { value: val })));
  }
  fillOptions(colorFilter, t('Filter by color', '색상 필터'), [['', t('All colors', '모든 색상')], ...colors]);
  fillOptions(noteFilter, t('Filter by note', '메모 필터'), [
    ['', t('All entries', '모든 항목')],
    ['yes', t('With notes', '메모 있음')],
    ['no', t('Without notes', '메모 없음')],
  ]);
  const listEl = make('ul', '', 'pl-annotation-list');
  const listMsg = make('p', '', 'pl-annotation-message');
  listMsg.setAttribute('role', 'status');
  let showAll = !unitPath;
  const currentTab = makeBtn(t('Current page', '현재 장'), () => setScope(false));
  const allTab = makeBtn(t('Whole book', '전체 교재'), () => setScope(true));
  currentTab.disabled = !unitPath;

  const normalize = (s: string): string => s.normalize().toLowerCase().replace(/\s+/g, ' ').trim();
  const includesQuery = (entry: AnnotationItem, q: string): boolean =>
    normalize(`${entry.note} ${entry.exactQuote}`).includes(q);

  function renderList(): void {
    const results = ordered().filter(
      (item) =>
        (showAll || item.unitPath === unitPath) &&
        (!colorFilter.value || item.color === colorFilter.value) &&
        (!noteFilter.value || Boolean(item.note) === (noteFilter.value === 'yes')) &&
        includesQuery(item, normalize(searchInput.value))
    );
    listMsg.textContent = results.length ? '' : t('No matching annotations.', '조건에 맞는 하이라이트·메모가 없습니다.');
    listEl.replaceChildren(
      ...results.map((item) => {
        const row = make('li');
        const label = make(
          'small',
          item.unitPath + (item.color ? ` · ${colors.get(item.color) ?? ''}` : '')
        );
        const quote = make('a', item.exactQuote);
        quote.href = itemLink(item, true);
        quote.onclick = (event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          drawer.close();
          goToItem(item);
        };
        row.append(label, quote);
        if (item.note) row.append(make('p', item.note));
        if (locations.get(item.id)?.changed) row.append(make('span', missingLabel, 'pl-source-changed'));
        row.append(makeBtn(t('Edit', '편집'), (event) => editNote(item, event.currentTarget as HTMLElement)));
        return row;
      })
    );
  }

  function setScope(wholeBook: boolean): void {
    showAll = wholeBook;
    currentTab.setAttribute('aria-pressed', String(!showAll));
    allTab.setAttribute('aria-pressed', String(showAll));
    renderList();
  }

  searchInput.oninput = colorFilter.onchange = noteFilter.onchange = renderList;
  filters.append(currentTab, allTab, searchInput, colorFilter, noteFilter);

  const drawerActions = make('div', '', 'pl-annotation-actions');
  const fileInput = make('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;
  const backupMessage = make('p', '', 'pl-annotation-message');
  backupMessage.setAttribute('role', 'status');
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const incoming = unpack(JSON.parse(await file.text()));
      if (
        updateItems(
          (previous) => {
            const merged = new Map(previous.map((item) => [item.id, item]));
            for (const item of incoming) {
              const old = merged.get(item.id);
              if (!old || Date.parse(item.updatedAt) > Date.parse(old.updatedAt)) merged.set(item.id, item);
            }
            return [...merged.values()];
          },
          (text) => {
            backupMessage.textContent = text;
          }
        )
      ) {
        backupMessage.textContent = t('Backup imported.', '백업을 가져왔습니다.');
      }
    } catch {
      backupMessage.textContent = t('Invalid annotation backup.', '올바른 하이라이트·메모 백업이 아닙니다.');
    } finally {
      fileInput.value = '';
    }
  };
  drawerActions.append(
    makeBtn(t('Export Markdown', 'Markdown 내보내기'), () =>
      downloadFile('pl-deep-notes.md', exportMarkdown(), 'text/markdown')
    ),
    makeBtn(t('Export JSON', 'JSON 내보내기'), () =>
      downloadFile('pl-deep-notes.json', JSON.stringify({ version: 1, items }, null, 2), 'application/json')
    ),
    makeBtn(t('Import JSON', 'JSON 가져오기'), () => fileInput.click()),
    makeBtn(closeLabel, () => drawer.close())
  );
  drawer.append(
    make('h2', t('My highlights & notes', '내 하이라이트·메모')),
    filters,
    drawerActions,
    fileInput,
    backupMessage,
    listMsg,
    listEl
  );

  function refresh(): void {
    const parents = new Set<Node>();
    for (const el of mainEl.querySelectorAll('.pl-user-highlight')) {
      if (el.parentNode) parents.add(el.parentNode);
      el.replaceWith(...el.childNodes);
    }
    for (const parent of parents) if (parent.isConnected) parent.normalize();
    for (const badge of mainEl.querySelectorAll('.pl-note-badge')) badge.remove();
    locations.clear();
    const cache = new Map<HTMLElement, Projection>();
    function project(block: HTMLElement): Projection {
      let cached = cache.get(block);
      if (!cached) {
        cached = projection(block);
        cache.set(block, cached);
      }
      return cached;
    }
    const ranges = new Map<HTMLElement, Array<{ start: number; end: number; item: AnnotationItem }>>();
    for (const item of items.filter((row) => row.unitPath === unitPath)) {
      const match = resolve(item, project);
      locations.set(item.id, match);
      const { block, changed } = match;
      if (block && item.note) {
        const badge = makeBtn(
          t('Note', '메모'),
          (event) => editNote(item, event.currentTarget as HTMLElement),
          'pl-note-badge'
        );
        block.after(badge);
      }
      if (!block || changed || !item.color || match.start === undefined || match.end === undefined) continue;
      const existing = ranges.get(block) || [];
      existing.push({ start: match.start, end: match.end, item });
      ranges.set(block, existing);
    }
    for (const [block, highlights] of ranges) paint(highlights, project(block).parts);
    count.textContent = `(${items.length})`;
    scheduleRail();
    if (drawer.open) renderList();
    document.dispatchEvent(new Event('reader-annotations-change'));
  }

  function hideToolbar(): void {
    toolbar.hidden = true;
    selection = null;
    selected = null;
  }

  function placeToolbar(rect: DOMRect): void {
    toolbar.hidden = false;
    const width = toolbar.offsetWidth;
    const height = toolbar.offsetHeight;
    const left = Math.min(rect.left, document.documentElement.clientWidth - width - 8);
    let top = rect.top - height - 8;
    if (top < 8) top = rect.bottom + 8;
    toolbar.style.left = `${Math.max(8, left)}px`;
    toolbar.style.top = `${Math.max(8, Math.min(top, innerHeight - height - 8))}px`;
  }

  function cancelSelection(): void {
    getSelection()?.removeAllRanges();
    hideToolbar();
  }

  toolbar.addEventListener('pointerdown', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('button')) event.preventDefault();
  });

  let selectionFrame = 0;
  document.addEventListener('selectionchange', () => {
    if (selectionFrame) return;
    selectionFrame = requestAnimationFrame(() => {
      selectionFrame = 0;
      const current = getSelection();
      if (!current || current.isCollapsed) {
        if (selection && !toolbar.contains(document.activeElement)) hideToolbar();
        return;
      }
      if (document.querySelector('dialog[open]') || mainEl.classList.contains('picking-passage')) return;
      const range = current.getRangeAt(0);
      const at = (node: Node): HTMLElement | null => {
        const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
        if (el?.closest(excluded)) return null;
        return el?.closest<HTMLElement>('[data-passage]') ?? null;
      };
      const start = at(range.startContainer);
      const end = at(range.endContainer);
      if (!start || !end || !blocks.includes(start) || !blocks.includes(end)) {
        hideToolbar();
        return;
      }
      const fromIdx = Math.min(blocks.indexOf(start), blocks.indexOf(end));
      const toIdx = Math.max(blocks.indexOf(start), blocks.indexOf(end));
      const chosen = blocks
        .slice(fromIdx, toIdx + 1)
        .map((block) => selectionAnchor(range, block))
        .filter((x): x is AnnotationItem => x !== null);
      if (!chosen.length) {
        hideToolbar();
        return;
      }
      selection = chosen;
      selected = null;
      toolbar.replaceChildren(
        colorButtons(null, (color) => {
          cancelSelection();
          updateItems((previous) => chosen.reduce((rows, item) => saveSelection(rows, item, { color }), previous));
        }),
        makeBtn(noteLabel, () => {
          cancelSelection();
          editNote(sameRange(items, chosen[0]) || { ...chosen[0], color: 'amber' }, start, chosen.slice(1));
        })
      );
      placeToolbar(range.getBoundingClientRect());
    });
  });

  mainEl.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const el = target?.closest<HTMLElement>('.pl-user-highlight');
    if (!el || !getSelection()?.isCollapsed) return;
    const item = items.find((row) => row.id === el.dataset.hlId);
    if (!item) return;
    selected = el;
    selection = null;
    toolbar.replaceChildren(
      colorButtons(item.color, (color) => {
        hideToolbar();
        updateItems((previous) =>
          previous.map((row) => (row.id === item.id ? { ...row, color, updatedAt: new Date().toISOString() } : row))
        );
      }),
      makeBtn(noteLabel, () => editNote(item, el)),
      makeBtn(t('Copy quote', '인용 복사'), () => {
        void (async () => {
          try {
            await navigator.clipboard.writeText(item.exactQuote);
            notify(t('Quote copied.', '인용문을 복사했습니다.'));
          } catch {
            notify(t('Could not copy the quote.', '인용문을 복사할 수 없습니다.'));
          }
        })();
      }),
      makeBtn(t('Delete', '삭제'), () => {
        hideToolbar();
        updateItems((previous) => previous.filter((row) => row.id !== item.id));
      })
    );
    placeToolbar(el.getBoundingClientRect());
  });

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (selected && !target?.closest('.pl-user-highlight,.pl-highlight-toolbar')) hideToolbar();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !toolbar.hidden) hideToolbar();
    if (event.altKey && event.key.toLowerCase() === 'h' && !toolbar.hidden) {
      event.preventDefault();
      toolbar.querySelector<HTMLElement>('button')?.focus();
    }
  });
  document.addEventListener('reader-dismiss', hideToolbar);
  addEventListener(
    'scroll',
    () => {
      if (selected) placeToolbar(selected.getBoundingClientRect());
      else if (selection && getSelection() && !getSelection()!.isCollapsed) {
        placeToolbar(getSelection()!.getRangeAt(0).getBoundingClientRect());
      }
    },
    { passive: true }
  );

  function openDrawer(): void {
    setScope(showAll);
    openModal(drawer, launch);
    searchInput.focus();
  }

  window.readerAnnotations = {
    mount(tools: HTMLElement, lane: HTMLElement | null): void {
      launch = makeBtn(name, () => openDrawer(), 'pl-annotations-launch');
      launch.setAttribute('aria-haspopup', 'dialog');
      launch.append(' ', count);
      tools.append(launch);
      lane?.append(rail);
      const boot = (): void => {
        refresh();
        const url = new URL(location.href);
        const item = items.find((row) => row.id === url.searchParams.get('annotation') && row.unitPath === unitPath);
        if (item) requestAnimationFrame(() => goToItem(item));
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot, { once: true });
      } else {
        boot();
      }
    },
    note(block: HTMLElement): void {
      const { text } = projection(block);
      const item = makeAnchor(block, text, 0, text.length);
      if (item) editNote(sameRange(items, item) || item, block);
    },
    commands(query: string) {
      const title = t('Open my highlights & notes', '내 하이라이트·메모 열기');
      const command = normalize(`${title} notes highlights 메모 형광펜`).includes(query)
        ? [{ title, open: openDrawer }]
        : [];
      if (!query) return command;
      return [
        ...command,
        ...ordered()
          .filter((item) => includesQuery(item, query))
          .map((item) => ({
            title: `${noteLabel} · ${(item.note || item.exactQuote).slice(0, 160)}`,
            href: itemLink(item, true),
            open: () => goToItem(item),
          })),
      ];
    },
  };

  const styles = document.createElement('style');
  styles.textContent = `
:root {
  --pl-ink: #241b14;
  --pl-amber: #ffdf83;
  --pl-mint: #a7e8bc;
  --pl-sky: #b6dcff;
  --pl-rose: #ffc3d9;
}
:root[data-textbook-dark] {
  --pl-ink: #fffaf2;
  --pl-amber: #674d14;
  --pl-mint: #23543b;
  --pl-sky: #204d70;
  --pl-rose: #722e50;
}
[data-hl-color="amber"] { --pl-swatch: var(--pl-amber); }
[data-hl-color="mint"] { --pl-swatch: var(--pl-mint); }
[data-hl-color="sky"] { --pl-swatch: var(--pl-sky); }
[data-hl-color="rose"] { --pl-swatch: var(--pl-rose); }
.pl-user-highlight,
.pl-highlight-colors button[data-hl-color] {
  background: var(--pl-swatch);
  color: var(--pl-ink);
}
.pl-user-highlight {
  border-radius: .16em;
  cursor: pointer;
  print-color-adjust: exact;
}
.pl-user-highlight :is(math, .katex, .term-ref) { color: inherit; }
.pl-highlight-toolbar,
.pl-annotation-dialog,
.pl-note-card,
.pl-annotations-status:not(:empty),
.pdf-download-menu > div {
  background: var(--textbook-surface, Canvas);
  color: var(--textbook-ink, CanvasText);
  border: 1px solid var(--textbook-border, GrayText);
  border-radius: .75rem;
  box-shadow: 0 4px 18px #0003;
  font: .9rem/1.45 system-ui, sans-serif;
  box-sizing: border-box;
}
.pl-highlight-toolbar {
  display: flex;
  position: fixed;
  z-index: 108;
  width: max-content;
  max-width: calc(100vw - 16px);
  flex-wrap: wrap;
  gap: .35rem;
  padding: .45rem;
}
.pl-highlight-toolbar[hidden] { display: none; }
.pl-highlight-colors,
.pl-annotation-actions {
  display: flex;
  flex-wrap: wrap;
  gap: .35rem;
  align-items: center;
}
:is(.pl-highlight-toolbar, .pl-annotation-dialog, .pl-note-card) button,
.pl-note-badge {
  border: 1px solid var(--textbook-border, GrayText);
  border-radius: .4rem;
  padding: .32rem .55rem;
  background: var(--textbook-raised, Canvas);
  color: inherit;
  cursor: pointer;
  font: inherit;
}
.pl-note-badge { font: .76rem/1.3 system-ui, sans-serif; }
.pl-annotations-count {
  margin-inline-start: .2rem;
  padding: .07em .3em;
  border: 1px solid var(--textbook-border, GrayText);
  border-radius: .7em;
  font-variant-numeric: tabular-nums;
}
:is(.pl-highlight-toolbar, .pl-annotation-dialog, .pl-note-card) button:is(:hover, [aria-pressed="true"]) {
  text-decoration: underline;
  border-color: currentColor;
}
.pl-highlight-colors button[data-hl-color] {
  background: var(--pl-swatch);
  color: var(--pl-ink);
}
.pl-annotation-dialog {
  width: min(32rem, calc(100% - 1rem));
  max-height: calc(100dvh - 2rem);
  padding: 1rem;
  overflow: auto;
  overscroll-behavior: contain;
}
.pl-annotation-dialog::backdrop { background: #09171d66; }
.pl-annotation-dialog h2 { margin: 0 0 .65rem; font-size: 1.25rem; }
.pl-annotation-dialog :is(textarea, input[type="search"], select) {
  max-width: 100%;
  box-sizing: border-box;
  font: inherit;
  color: inherit;
  background: var(--textbook-raised, Canvas);
  border: 1px solid var(--textbook-border, GrayText);
  border-radius: .35rem;
  padding: .4rem;
}
.pl-annotation-dialog textarea { width: 100%; margin: .55rem 0; resize: vertical; }
.pl-note-editor blockquote {
  margin: 0;
  max-height: 8rem;
  overflow: auto;
  padding-inline-start: .7rem;
  border-inline-start: 2px solid currentColor;
  white-space: pre-wrap;
}
.pl-annotation-drawer {
  inset: 0 0 0 auto;
  margin: 0;
  max-height: 100dvh;
  height: 100dvh;
}
.pl-annotation-drawer .pl-annotation-actions + .pl-annotation-actions { margin-top: .65rem; }
.pl-annotation-list { padding: 0; list-style: none; margin-bottom: 0; }
.pl-annotation-list li {
  display: grid;
  gap: .35rem;
  justify-items: start;
  padding: .65rem 0;
  border-top: 1px solid var(--textbook-border, GrayText);
}
.pl-annotation-list a { color: var(--textbook-link, LinkText); }
.pl-annotation-list p, .pl-note-card p { white-space: pre-wrap; margin: 0; }
.pl-note-card p {
  max-height: 8em;
  overflow: auto;
  margin-bottom: .4rem;
}
.pl-note-card { padding: .55rem; box-shadow: none; }
.pl-note-rail { display: grid; gap: .45rem; padding: .45rem; }
.pl-note-rail:empty, .pl-annotation-message:empty { display: none; }
.pl-source-changed { font-size: .8rem; border: 1px solid; border-radius: .3rem; padding: .1rem .35rem; }
.pl-annotation-dialog, .pl-note-card { overflow-wrap: anywhere; }
.pl-annotations-status:not(:empty) {
  position: fixed;
  z-index: 109;
  inset: auto 1rem 1rem auto;
  max-width: calc(100vw - 2rem);
  padding: .5rem .75rem;
  pointer-events: none;
}
.pl-annotation-flash { animation: pl-annotation-flash .55s ease-in-out 3 alternate; }
@keyframes pl-annotation-flash {
  from, to { outline: 2px solid transparent; }
  50% { outline: 2px solid currentColor; }
}
.pdf-download-menu { position: relative; display: inline-block; }
.pdf-download-menu > summary {
  list-style: none;
  padding: .4rem .6rem;
  background: var(--textbook-surface, #fff);
  color: var(--textbook-link, #20554a);
  border: 1px solid var(--textbook-border, #c4d0cc);
  border-radius: .35rem;
  cursor: pointer;
  user-select: none;
}
.pdf-download-menu > summary::-webkit-details-marker { display: none; }
.pdf-download-menu > summary:hover,
.pdf-download-menu[open] > summary {
  background: var(--textbook-raised, #e4f2ec);
  border-color: currentColor;
}
.pdf-download-menu > div {
  position: absolute;
  z-index: 40;
  inset: calc(100% + .35rem) 0 auto auto;
  min-width: 15.5rem;
  padding: .45rem;
  display: grid;
  gap: .2rem;
}
.pdf-download-menu a {
  display: block;
  padding: .42rem .6rem;
  border-radius: .4rem;
  text-decoration: none;
  color: inherit;
}
.pdf-download-menu a:is(:hover, :focus-visible) {
  background: var(--textbook-raised, #e4f2ec);
  color: var(--textbook-link, #20554a);
}
@container main (min-width: 60rem) {
  .pl-note-badge { display: none; }
  .pl-note-rail {
    grid-row: 2;
    position: sticky;
    top: 0;
    z-index: 1;
    max-height: 45dvh;
    overflow: auto;
    background: var(--textbook-surface, Canvas);
  }
}
@media screen {
  html[data-context-lane-visible] #toc .split-toc:not(.book),
  html[data-context-lane-visible] #toc .deep-section-nav { display: none; }
  html[data-context-lane-visible] #toc .split-tocs { margin-top: .75rem; }
  html[data-context-lane-visible] #toc .split-toc.book {
    margin-top: 0;
    padding-top: 0;
    border-top: 0;
  }
  #toc .course-toc [aria-current="page"] {
    font-weight: 600;
    background: #eaf2ef;
    color: #163d35;
    border-inline-start: 2.5px solid #20554a;
  }
  html[data-textbook-dark] #toc .course-toc [aria-current="page"] {
    background: var(--textbook-raised, #293641);
    color: var(--textbook-ink, #e6edf3);
    border-inline-start-color: var(--textbook-link, #9be3cb);
  }
  .context-lane strong {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: .5rem;
  }
  .context-lane a.context-lane-top {
    padding: .15rem .45rem;
    border-inline-start: 0;
    border: 1px solid var(--textbook-border, #d9e3e0);
    border-radius: .35rem;
    font-size: .78rem;
    font-weight: 500;
    color: var(--textbook-muted, #485967);
    white-space: nowrap;
    flex: none;
  }
  .context-lane a.context-lane-top:is(:hover, :focus-visible) {
    border-color: currentColor;
    color: var(--textbook-link, #175246);
    background: var(--textbook-raised, #eff6f3);
  }
  .reader-resume {
    display: flex;
    align-items: center;
    gap: .25rem;
    width: fit-content;
    max-width: 100%;
    margin: .15rem 0 1rem;
    padding: .2rem .3rem .2rem .75rem;
    border: 1px solid var(--textbook-border, #c4d0cc);
    border-radius: 999px;
    background: var(--textbook-surface, #f5f9f8);
    color: var(--textbook-link, #1b473e);
    font: 500 .86rem/1.4 system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
    box-sizing: border-box;
  }
  .reader-resume-link {
    color: inherit;
    text-decoration: none;
    padding: .2rem .25rem .2rem 0;
    overflow-wrap: anywhere;
  }
  .reader-resume-link:is(:hover, :focus-visible) { text-decoration: underline; }
  .reader-resume-dismiss {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 1.7rem;
    height: 1.7rem;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--textbook-muted, #526578);
    font: 500 1.05rem/1 system-ui, sans-serif;
    cursor: pointer;
  }
  .reader-resume-dismiss:is(:hover, :focus-visible) {
    background: var(--textbook-raised, #e4f2ec);
    color: var(--textbook-ink, #163d35);
  }
  html[data-textbook-dark] .reader-resume {
    background: var(--textbook-surface, #202a32);
    border-color: var(--textbook-border, #516471);
    color: var(--textbook-link, #9be3cb);
  }
  html[data-textbook-dark] .reader-resume-dismiss { color: var(--textbook-muted, #abbac7); }
  html[data-textbook-dark] .reader-resume-dismiss:is(:hover, :focus-visible) {
    background: var(--textbook-raised, #293641);
    color: var(--textbook-ink, #e6edf3);
  }
}
@media (max-width: 700px) {
  .reader-resume { border-radius: .75rem; }
  .reader-resume-dismiss, .pdf-download-menu > summary { min-width: 44px; min-height: 44px; }
}
@media (max-width: 40rem) {
  .pl-note-editor {
    inset: auto 0 0;
    max-height: 82dvh;
    margin: 0 auto;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pl-annotation-flash { animation: none; outline: 2px solid currentColor; }
}
@media (forced-colors: active) {
  .pl-user-highlight { outline: 1px solid currentColor; text-decoration: underline; }
  .pl-highlight-colors button, .reader-resume { border-color: ButtonText; }
  #toc .course-toc [aria-current="page"] { border-inline-start-color: Highlight; }
}
@media print {
  .pl-highlight-toolbar, .pl-annotation-dialog, .pl-note-badge,
  .pl-annotations-status, .pl-note-rail, .pl-annotations-launch, .pdf-download-menu { display: none !important; }
  .pl-user-highlight { background: var(--pl-swatch); color: #241b14; }
  :root, :root[data-textbook-dark] {
    --pl-amber: #ffedba;
    --pl-mint: #d5f1dc;
    --pl-sky: #d7e9f8;
    --pl-rose: #fbdce7;
  }
}
`;
  document.head.append(styles);
})();

// 3. Reader controls, ⌘K command palette, 3-mode theme, right-rail context lane,
//    xref hover previews, passage toolbar, and PDF download menu.
(() => {
  interface CommandRow {
    kind: 'section' | 'term' | 'result' | 'lean' | 'workbook' | 'page';
    href: string;
    en: string;
    ko?: string;
    number?: string;
    names: string[];
    text: string;
  }

  interface XrefEntry {
    title: string;
    number: string;
    section: string;
    summary: string;
  }

  interface RecentReading {
    edition: 'ko' | 'en';
    unit: string;
    sectionId: string;
    title: string;
  }

  const root = document.documentElement;
  const main = document.querySelector<HTMLElement>('main');
  const editions = main?.querySelector<HTMLElement>('.edition-switch');
  if (!main || !editions || main.querySelector('.reader-tools')) return;
  const mainEl = main;
  const ko = root.lang === 'ko';
  const lang: 'ko' | 'en' = ko ? 'ko' : 'en';
  const t = (en: string, kr: string): string => (ko ? kr : en);
  const unit = mainEl.querySelector<HTMLElement>('.study')?.dataset.slug || mainEl.dataset.pageSlug || '';
  const annotations = window.readerAnnotations;

  function element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    textContent = '',
    className = ''
  ): HTMLElementTagNameMap[K] {
    return Object.assign(document.createElement(tag), { textContent, className });
  }
  const makeButton = (text: string, className = ''): HTMLButtonElement =>
    Object.assign(element('button', text, className), { type: 'button' as const });

  const tools = element('div', '', 'reader-tools');
  editions.after(tools);

  function readStore<T>(k: string): T | null {
    try {
      const raw = localStorage.getItem(`pl-reader:${k}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  function saveStore(k: string, value: unknown): boolean {
    try {
      localStorage.setItem(`pl-reader:${k}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function themeControl(): void {
    const modes = ['system', 'light', 'dark'] as const;
    type ThemeMode = (typeof modes)[number];
    const labels = [t('System', '시스템'), t('Light', '라이트'), t('Dark', '다크')];
    const toggle = makeButton('', 'reader-theme');
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const forced = matchMedia('(forced-colors: active)');
    let mode = readStore<ThemeMode>('theme');
    if (!mode || !modes.includes(mode)) {
      try {
        const legacy = localStorage.getItem('pl-deep-book-theme');
        if (legacy === 'light' || legacy === 'dark') {
          mode = legacy;
          saveStore('theme', mode);
        } else {
          mode = 'system';
        }
      } catch {
        mode = 'system';
      }
    }
    let currentMode: ThemeMode = mode;
    function apply(): void {
      const enabled = !forced.matches && (currentMode === 'dark' || (currentMode === 'system' && dark.matches));
      root.toggleAttribute('data-textbook-dark', enabled);
      const idx = modes.indexOf(currentMode);
      toggle.textContent = `${t('Theme · ', '테마 · ')}${labels[idx]}`;
      toggle.title = `${t('Switch to ', '다음 테마 · ')}${labels[(idx + 1) % modes.length]}`;
    }
    toggle.onclick = () => {
      currentMode = modes[(modes.indexOf(currentMode) + 1) % modes.length];
      saveStore('theme', currentMode);
      apply();
    };
    dark.addEventListener('change', apply);
    forced.addEventListener('change', apply);
    window.addEventListener('storage', (e) => {
      if (e.key === 'pl-reader:theme') {
        const updated = readStore<ThemeMode>('theme');
        if (updated && modes.includes(updated)) {
          currentMode = updated;
          apply();
        }
      }
    });
    tools.append(toggle);
    apply();
  }

  function commandPalette(): void {
    const launch = makeButton(t('Search ⌘K', '검색 ⌘K'), 'command-launch');
    launch.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
    launch.setAttribute('aria-haspopup', 'dialog');
    tools.append(launch);
    const dialog = element('dialog', '', 'command-palette');
    const title = t('Search 43 chapters, workbooks, terms, Lean & notes', '43장·추가 연습·용어·Lean·개인 메모 검색');
    dialog.setAttribute('aria-label', title);
    const input = element('input');
    input.type = 'search';
    input.placeholder = title;
    input.setAttribute('aria-label', title);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', 'command-results');
    input.setAttribute('aria-expanded', 'true');
    const close = makeButton(t('Close', '닫기'));
    close.onclick = () => dialog.close();
    const list = element('div');
    list.id = 'command-results';
    list.setAttribute('role', 'listbox');
    const status = element('div');
    status.setAttribute('role', 'status');
    dialog.append(input, close, status, list);
    document.body.append(dialog);

    const normalize = (s: string): string => s.normalize().toLowerCase().replace(/\s+/g, ' ').trim();
    const kinds: Record<CommandRow['kind'], string> = {
      section: t('Chapter / Section', '장·절'),
      workbook: t('Workbook', '추가 연습'),
      page: t('Guide', '학습 도구'),
      term: t('Term', '용어'),
      result: t('Result', '정의·정리'),
      lean: 'Lean 4',
    };
    let rows: CommandRow[] | undefined;
    let current = 0;
    let previous: HTMLElement | null = null;

    function select(index: number): void {
      if (!list.children.length) return;
      current = (index + list.children.length) % list.children.length;
      const active = list.children[current] as HTMLElement;
      for (const item of list.children) item.setAttribute('aria-selected', String(item === active));
      input.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    }

    function search(): void {
      const query = normalize(input.value);
      const words = query ? query.split(' ') : [];
      const found = (rows || []).filter((row) => words.every((word) => row.text.includes(word)));
      const rank = (row: CommandRow): number =>
        row.number === query || row.names.includes(query)
          ? 0
          : row.names.some((n) => n.startsWith(query))
            ? 1
            : 2;
      found.sort((a, b) => rank(a) - rank(b));
      list.replaceChildren();
      input.removeAttribute('aria-activedescendant');
      const siteRoot = sharedSiteRoot();
      const editionRoot = new URL('.', document.baseURI);
      const personal = annotations?.commands(query) || [];
      const results = [
        ...personal,
        ...found.map((row) => {
          const isSiteRelative =
            row.kind === 'lean' || row.href.startsWith('lean/') || row.href.startsWith('ko/');
          const resolvedHref = isSiteRelative
            ? new URL(row.href, siteRoot).href
            : row.en && !row.ko
              ? new URL(row.href, siteRoot).href
              : row.ko && !row.en
                ? new URL(`ko/${row.href}`, siteRoot).href
                : new URL(row.href, editionRoot).href;
          return {
            title: `${kinds[row.kind] || kinds.section} · ${(ko ? row.ko : row.en) || row.en || row.ko || ''}`,
            href: resolvedHref,
            open: undefined as (() => void) | undefined,
          };
        }),
      ];
      status.textContent = results.length ? '' : t('No matches', '검색 결과가 없습니다');
      for (const row of results.slice(0, 35)) {
        const item = element('a', row.title);
        item.href = row.href || '#';
        item.id = `command-${list.children.length}`;
        item.tabIndex = -1;
        item.setAttribute('role', 'option');
        item.onclick = (event) => {
          dialog.close();
          if (row.open) {
            event.preventDefault();
            row.open();
          }
        };
        list.append(item);
      }
      select(0);
    }

    function returnTarget(active: Element | null): HTMLElement | null {
      if (!active) return null;
      if (active.closest('.passage-actions')) {
        const passage = mainEl.querySelector<HTMLElement>('.passage-active');
        if (passage && !passage.hasAttribute('tabindex')) passage.tabIndex = -1;
        return passage;
      }
      if (active.closest('.term-popover')) return mainEl.querySelector<HTMLElement>('.term-ref[aria-expanded=true]');
      if (active.closest('.reader-note-card')) {
        return active.closest('.reader-notes')?.querySelector<HTMLElement>('.reader-note-marker') ?? null;
      }
      return active instanceof HTMLElement ? active : null;
    }

    async function open(): Promise<void> {
      if (document.querySelector('dialog[open]')) return;
      previous = returnTarget(document.activeElement);
      document.dispatchEvent(new Event('reader-dismiss'));
      dialog.showModal();
      input.focus();
      input.select();
      search();
      if (rows) return;
      status.textContent = t('Loading…', '불러오는 중…');
      try {
        const response = await fetch('static/command-index.json');
        const rawRows = (await response.json()) as Array<Omit<CommandRow, 'names' | 'text'>>;
        rows = rawRows.map((row) => {
          const names = [row.en, row.ko, row.href].filter((x): x is string => Boolean(x)).map(normalize);
          return { ...row, names, text: names.join(' ') };
        });
        search();
      } catch {
        status.textContent = t('Index unavailable. Use the book search.', '색인을 불러올 수 없습니다. 상단 검색을 이용하세요.');
      }
    }

    launch.onclick = () => void open();
    dialog.onclose = () => {
      if (dialog.open) return;
      (previous?.getClientRects().length && previous !== document.body ? previous : launch).focus({
        preventScroll: true,
      });
    };
    input.oninput = search;
    document.addEventListener('reader-annotations-change', () => {
      if (dialog.open) search();
    });
    dialog.onkeydown = (event) => {
      if (event.isComposing) return;
      if (event.key === 'Escape') dialog.close();
      else if (event.target !== input) return;
      else if (event.key === 'Enter') (list.children[current] as HTMLElement | undefined)?.click();
      else if (event.key === 'ArrowDown') select(current + 1);
      else if (event.key === 'ArrowUp') select(current - 1);
      else return;
      event.preventDefault();
    };
    document.addEventListener('keydown', (event) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (
        event.defaultPrevented ||
        event.isComposing ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k' ||
        target?.isContentEditable ||
        target?.closest('input,textarea,select,.lean-lab,.monaco-editor,.cm-editor,dialog')
      ) {
        return;
      }
      event.preventDefault();
      void open();
    });
  }

  function formatResumeUnit(unitSlug: string): string {
    const ch = unitSlug.match(/^chapter-([a-z0-9-]+)$/);
    if (ch) return formatDeepUnitId(ch[1]);
    const wb = unitSlug.match(/^workbook-([a-z0-9-]+)$/);
    if (wb) return `${ko ? '추가 연습 ' : 'Workbook '}${formatDeepUnitId(wb[1])}`;
    return unitSlug;
  }

  function formatResumeLabel(recent: RecentReading): string {
    const unitLabel = formatResumeUnit(recent.unit);
    const sectionTitle = (typeof recent.title === 'string' ? recent.title : '')
      .replace(/\u00a0/g, ' ')
      .replace(/^§\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();
    const target = sectionTitle ? (unitLabel ? `${unitLabel} · ${sectionTitle}` : sectionTitle) : unitLabel;
    return `${t('Continue reading: ', '이어 읽기: ')}${target} →`;
  }

  function mountCoverResume(k: string, recent: RecentReading | null): void {
    if (
      location.hash ||
      !mainEl.querySelector('.titlepage') ||
      recent?.edition !== lang ||
      !/^(?:chapter|workbook)-[a-z0-9-]+$/.test(recent.unit) ||
      typeof recent.sectionId !== 'string' ||
      !recent.sectionId
    ) {
      return;
    }
    const resume = element('div', '', 'reader-resume');
    const link = element('a', formatResumeLabel(recent), 'reader-resume-link');
    link.href = `${recent.unit}/index.html#${encodeURIComponent(recent.sectionId)}`;
    const dismiss = makeButton('×', 'reader-resume-dismiss');
    dismiss.title = t('Close', '닫기');
    dismiss.setAttribute('aria-label', t('Dismiss continue reading', '이어 읽기 닫기'));
    dismiss.onclick = () => {
      const hadFocus = resume.contains(document.activeElement);
      resume.remove();
      try {
        localStorage.removeItem(`pl-reader:${k}`);
      } catch {
        // Ignore storage removal errors.
      }
      if (hadFocus) tools.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    };
    resume.append(link, dismiss);
    tools.after(resume);
  }

  function revealCurrentBookEntry(): void {
    const toc = document.getElementById('toc');
    const activeEntry = toc?.querySelector<HTMLElement>('.split-toc.book [aria-current="page"], .course-toc [aria-current="page"]');
    if (!toc || !activeEntry || toc.clientHeight <= 0 || !activeEntry.getClientRects().length) return;
    const tocRect = toc.getBoundingClientRect();
    const entryRect = activeEntry.getBoundingClientRect();
    if (entryRect.top < tocRect.top + 8 || entryRect.bottom > tocRect.bottom - 8) {
      toc.scrollTop += entryRect.top - tocRect.top - (toc.clientHeight - entryRect.height) / 2;
    }
  }

  function readingPosition(): void {
    const k = `recent:${lang}`;
    mountCoverResume(k, readStore<RecentReading>(k));
    if (!unit) {
      revealCurrentBookEntry();
      return;
    }
    const headings = [...mainEl.querySelectorAll<HTMLElement>('h2[id],h3[id]')].filter(
      (h) => !h.closest('.study')
    );
    if (!headings.length) {
      revealCurrentBookEntry();
      return;
    }
    const label = t('On this page', '이 장의 절');
    const lane = element('nav', '', 'context-lane');
    lane.setAttribute('aria-label', label);
    const header = element('strong');
    header.append(element('span', label));
    const topHeading = mainEl.querySelector<HTMLElement>('h1[id]');
    if (topHeading) {
      const topLink = element('a', t('↑ Top', '↑ 맨 위'), 'context-lane-top');
      topLink.href = String(new URL(`#${topHeading.id}`, location.href));
      const topLabel = t('Back to top of chapter', '장 맨 위로 이동');
      topLink.title = topLabel;
      topLink.setAttribute('aria-label', topLabel);
      header.append(topLink);
    }
    lane.append(header);
    const links = headings.map((h) => {
      const link = element('a', (h.textContent || '').replace(/🔗/g, '').trim(), h.localName);
      link.href = String(new URL(`#${h.id}`, location.href));
      lane.append(link);
      return link;
    });
    mainEl.append(lane);

    function syncLaneVisibility(): void {
      const visible = lane.isConnected && getComputedStyle(lane).display !== 'none';
      root.toggleAttribute('data-context-lane-visible', visible);
    }
    syncLaneVisibility();
    if (typeof ResizeObserver === 'function') {
      const laneObserver = new ResizeObserver(syncLaneVisibility);
      laneObserver.observe(mainEl);
      laneObserver.observe(lane);
    }
    window.addEventListener('resize', syncLaneVisibility, { passive: true });
    matchMedia('print').addEventListener('change', syncLaneVisibility);
    revealCurrentBookEntry();

    let active: HTMLAnchorElement | undefined;
    let frame = 0;
    let lastSaved: HTMLAnchorElement | undefined;
    function update(): void {
      frame = 0;
      const line = (document.querySelector('header')?.getBoundingClientRect().bottom || 0) + 32;
      let index = -1;
      headings.forEach((h, i) => {
        if (h.getClientRects().length && h.getBoundingClientRect().top <= line) index = i;
      });
      const next = links[Math.max(index, 0)];
      if (active !== next && next) {
        active?.removeAttribute('aria-current');
        active = next;
        active.setAttribute('aria-current', 'location');
        lane.scrollTop = active.offsetTop - lane.clientHeight / 2;
      }
      if (index >= 0 && active && active !== lastSaved && /^(?:chapter|workbook)-/.test(unit)) {
        saveStore(k, { edition: lang, unit, sectionId: headings[index].id, title: active.textContent || '' });
        lastSaved = active;
      }
    }
    function schedule(): void {
      if (!frame) frame = requestAnimationFrame(update);
    }
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(schedule);
      headings.forEach((h) => observer.observe(h));
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('toggle', schedule, true);
    update();
  }

  function previews(): void {
    const card = element('aside', '', 'xref-preview');
    card.setAttribute('role', 'tooltip');
    card.id = 'xref-preview';
    card.hidden = true;
    document.body.append(card);
    const base = sharedSiteRoot();
    let index: Promise<Record<string, XrefEntry>> | undefined;
    let active: HTMLAnchorElement | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function close(): void {
      clearTimeout(timer);
      active?.removeAttribute('aria-describedby');
      active = null;
      card.hidden = true;
    }

    function position(): void {
      if (card.hidden || !active) return;
      const rect = active.getBoundingClientRect();
      card.style.left = `${Math.max(8, Math.min(rect.left, root.clientWidth - card.offsetWidth - 8))}px`;
      const above = rect.top - card.offsetHeight;
      card.style.top = `${Math.max(8, rect.bottom + card.offsetHeight < innerHeight ? rect.bottom : above)}px`;
    }

    async function show(link: HTMLAnchorElement, href: string): Promise<void> {
      index ??= fetch('static/xref-index.json')
        .then((response) => response.json() as Promise<Record<string, XrefEntry>>)
        .catch((): Record<string, XrefEntry> => ({}));
      const entries = await index;
      if (active !== link || mainEl.classList.contains('picking-passage')) return;
      let entry: XrefEntry | undefined = entries[href];
      if (!entry) {
        const [page, section] = href.split('#');
        const matches = Object.entries(entries).filter(
          ([key, row]) => key.startsWith(`${page}#`) && row.section === section
        );
        if (matches.length === 1) entry = matches[0][1];
      }
      if (!entry) return;
      document.dispatchEvent(new Event('reader-dismiss'));
      active = link;
      link.setAttribute('aria-describedby', card.id);
      const head = element('strong', entry.title);
      const body = element('div', entry.summary);
      card.replaceChildren(head, body);
      window.studyMath?.render(head, entry.title);
      window.studyMath?.render(body, entry.summary);
      card.hidden = false;
      position();
    }

    function enter(event: Event): void {
      const target = event.target instanceof Element ? event.target : null;
      const relTarget = (event as MouseEvent | FocusEvent).relatedTarget;
      const link = target?.closest<HTMLAnchorElement>('a[href]');
      if (
        !link ||
        event.defaultPrevented ||
        mainEl.classList.contains('picking-passage') ||
        !link.closest('[data-passage]') ||
        !link.hash ||
        !link.href.startsWith(base.href) ||
        (relTarget instanceof Node && link.contains(relTarget))
      ) {
        return;
      }
      close();
      active = link;
      const href = link.href.slice(base.href.length).replace('/#', '/index.html#');
      timer = setTimeout(() => void show(link, href), 200);
    }

    function leave(): void {
      clearTimeout(timer);
      if (card.hidden) close();
      else timer = setTimeout(close, 200);
    }

    mainEl.addEventListener('mouseover', enter);
    mainEl.addEventListener('focusin', enter);
    mainEl.addEventListener('mouseout', (event) => {
      const target = event.target instanceof Node ? event.target : null;
      const rel = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (target && active?.contains(target) && (!rel || !active.contains(rel))) leave();
    });
    mainEl.addEventListener('focusout', (event) => {
      if (event.target === active) close();
    });
    card.onmouseenter = () => clearTimeout(timer);
    card.onmouseleave = leave;
    document.addEventListener('reader-dismiss', close);
    document.addEventListener('click', close);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !active) return;
      if (!card.hidden) event.preventDefault();
      close();
    });
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, { passive: true });
  }

  function passageActions(): void {
    const panel = mainEl.querySelector<HTMLElement>('.study');
    const wrapper = mainEl.querySelector<HTMLElement>('.content-wrapper');
    if (!panel || !wrapper) return;
    const panelEl = panel;
    const wrapperEl = wrapper;

    const start = makeButton(t('Passage actions', '문단 도구'), 'passage-launch');
    tools.append(start);
    const bar = element('div', '', 'passage-actions');
    bar.hidden = true;
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', start.textContent || '');
    const ask = makeButton(t('Ask / correct', '질문/정정'));
    const confused = makeButton(t('Confused', '헷갈려요'));
    const copy = makeButton('¶');
    copy.title = t('Copy passage link', '문단 링크 복사');
    copy.setAttribute('aria-label', copy.title);
    const hint = element('div');
    hint.setAttribute('role', 'status');
    bar.append(ask, confused, copy);

    let block: HTMLElement | null = null;
    let hoverTimer: ReturnType<typeof setTimeout> | undefined;
    let leaveTimer: ReturnType<typeof setTimeout> | undefined;
    let key = '';
    let moving = false;

    if (annotations) {
      const note = makeButton(t('Note', '메모'), 'passage-note');
      note.onclick = () => {
        const target = block;
        hide();
        if (target) annotations.note(target);
      };
      bar.append(note);
    }

    const icons = [
      'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2 M8 9h8 M8 13h5',
      'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.2c-1 .8-2 1-2 2.8 M12 17v.2',
      'M10 14l4-4 M8 12l-2 2a4 4 0 0 0 6 6l3-3 M16 12l2-2a4 4 0 0 0-6-6L9 7',
      'M4 5h8 M4 5v15h15v-8 M9 15l1-4 8-8 3 3-8 8z M16 5l3 3',
    ];
    Array.from(bar.children).forEach((control, index) => {
      const el = control as HTMLElement;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', icons[index] || icons[0]);
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.append(path);
      el.title ||= el.textContent || '';
      el.setAttribute('aria-label', el.title);
      el.prepend(svg);
    });
    bar.append(hint);
    document.body.append(bar);

    function cancelLeave(): void {
      clearTimeout(leaveTimer);
      leaveTimer = undefined;
    }
    function closeBar(): void {
      cancelLeave();
      bar.hidden = true;
      block?.classList.remove('passage-active');
    }
    function hide(): void {
      clearTimeout(hoverTimer);
      closeBar();
    }
    function position(): void {
      if (bar.hidden || !block) return;
      const rect = block.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) {
        hide();
        return;
      }
      const style = getComputedStyle(wrapperEl);
      const gutter = Boolean(style.getPropertyValue('--passage-gutter').trim());
      bar.classList.toggle('in-gutter', gutter);
      const anchor = block.closest('.table-scroll') || block;
      const focused = bar.querySelector<HTMLElement>(':focus');
      moving = true;
      if (gutter) {
        if (bar.parentElement !== document.body) document.body.append(bar);
        const right = wrapperEl.getBoundingClientRect().right;
        bar.style.left = `${right - (parseFloat(style.paddingRight) + bar.offsetWidth) / 2}px`;
        bar.style.top = `${Math.max(54, Math.min(rect.top, innerHeight - bar.offsetHeight - 6))}px`;
      } else if (anchor.nextElementSibling !== bar) {
        anchor.after(bar);
      }
      moving = false;
      if (focused && document.activeElement !== focused) focused.focus({ preventScroll: true });
    }
    if (typeof ResizeObserver === 'function') new ResizeObserver(position).observe(wrapperEl);

    function show(target: HTMLElement | null | undefined): void {
      if (
        !target ||
        mainEl.classList.contains('picking-passage') ||
        !getSelection()?.isCollapsed ||
        document.querySelector(
          'dialog[open],.study-selection:not([hidden]),.reader-note-card:not([hidden]),.term-popover:not([hidden]),.xref-preview:not([hidden])'
        )
      ) {
        return;
      }
      cancelLeave();
      block?.classList.remove('passage-active');
      block = target;
      block.classList.add('passage-active');
      key = `confused:${lang}:${block.id}`;
      confused.setAttribute('aria-pressed', String(Boolean(readStore<boolean>(key))));
      hint.textContent = '';
      bar.hidden = false;
      position();
    }
    function later(): void {
      if (leaveTimer === undefined && !bar.matches(':focus-within')) {
        leaveTimer = setTimeout(closeBar, 250);
      }
    }
    function trackPointer(event: PointerEvent, target: EventTarget | null): void {
      if (bar.hidden || event.pointerType === 'touch' || !block) return;
      if ((target instanceof Node && block.contains(target)) || (target instanceof Node && bar.contains(target))) {
        cancelLeave();
        return;
      }
      if (
        bar.classList.contains('in-gutter') &&
        target instanceof Element &&
        !target.closest('[data-passage], .context-lane')
      ) {
        const passage = block.getBoundingClientRect();
        const tb = bar.getBoundingClientRect();
        const pad = 10;
        const { clientX: x, clientY: y } = event;
        if (
          x >= Math.min(passage.left, tb.left) - pad &&
          x <= Math.max(passage.right, tb.right) + pad &&
          y >= Math.min(passage.top, tb.top) - pad &&
          y <= Math.max(passage.bottom, tb.bottom) + pad
        ) {
          cancelLeave();
          return;
        }
      }
      later();
    }

    mainEl.addEventListener('pointerover', (event) => {
      const targetEl = event.target instanceof Element ? event.target : null;
      const target = targetEl?.closest<HTMLElement>('[data-passage]');
      const rel = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (!target || bar.matches(':focus-within') || event.pointerType === 'touch' || (rel && target.contains(rel))) {
        return;
      }
      if (target === block && !bar.hidden) {
        cancelLeave();
        return;
      }
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => show(target), 300);
    });
    mainEl.addEventListener('pointerout', (event) => {
      const targetEl = event.target instanceof Element ? event.target : null;
      const target = targetEl?.closest<HTMLElement>('[data-passage]');
      const rel = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (!target || (rel && target.contains(rel))) return;
      clearTimeout(hoverTimer);
      trackPointer(event, event.relatedTarget);
    });
    document.addEventListener(
      'pointermove',
      (event) => {
        if (bar.classList.contains('in-gutter')) trackPointer(event, event.target);
      },
      { passive: true }
    );
    document.addEventListener('pointerout', (event) => {
      if (!event.relatedTarget) trackPointer(event, null);
    });
    mainEl.addEventListener('focusin', (event) => {
      const targetEl = event.target instanceof Element ? event.target : null;
      if (!targetEl || bar.contains(targetEl)) return;
      const target = targetEl.closest<HTMLElement>('[data-passage]');
      if (target && !targetEl.closest('a,button,.term-ref')) show(target);
      else hide();
    });
    mainEl.addEventListener('focusout', (event) => {
      const rel = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (event.target === block && (!rel || !bar.contains(rel))) hide();
    });
    bar.onpointerenter = cancelLeave;
    bar.onpointerleave = (event) => trackPointer(event, event.relatedTarget);
    bar.addEventListener('focusin', cancelLeave);
    bar.addEventListener('focusout', (event) => {
      const rel = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (!moving && (!rel || !bar.contains(rel))) hide();
    });
    start.onclick = () => {
      const first = [...mainEl.querySelectorAll<HTMLElement>('[data-passage]')].find(
        (p) => p.getClientRects().length && p.getBoundingClientRect().bottom > 56
      );
      first?.scrollIntoView({ block: 'nearest' });
      show(first);
      ask.focus({ preventScroll: true });
    };
    bar.onkeydown = (event) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      if (!block) return;
      const visibleBlocks = [...mainEl.querySelectorAll<HTMLElement>('[data-passage]')].filter(
        (p) => p.getClientRects().length > 0
      );
      const next = visibleBlocks[visibleBlocks.indexOf(block) + (event.key === 'ArrowDown' ? 1 : -1)];
      if (!next) return;
      next.scrollIntoView({ block: 'center' });
      show(next);
    };
    document.addEventListener('keydown', (event) => {
      if (!event.defaultPrevented && event.key === 'Escape' && !bar.hidden) {
        event.preventDefault();
        if (bar.contains(document.activeElement) && block) {
          block.tabIndex = -1;
          block.focus({ preventScroll: true });
        }
        hide();
      }
    });
    for (const [control, action] of [
      [ask, 'ask'],
      [copy, 'copy'],
    ] as const) {
      control.onclick = () => {
        const target = block;
        hide();
        if (target) {
          panelEl.dispatchEvent(new CustomEvent('passage-action', { detail: { block: target, action } }));
        }
      };
    }
    confused.onclick = () => {
      if (!block) return;
      const on = confused.getAttribute('aria-pressed') !== 'true';
      if (!saveStore(key, on)) {
        hint.textContent = t('Device storage unavailable', '기기에 저장할 수 없습니다');
      } else {
        confused.setAttribute('aria-pressed', String(on));
        const term =
          block.querySelector<HTMLElement>('.term-ref') ||
          block.closest('section')?.querySelector<HTMLElement>('.term-ref');
        hint.textContent = on ? t('Ask a question with 💬', '💬 질문 남기기') : '';
        if (on && term?.dataset.termId) {
          const review = element('a', `${t('Review · ', '복습 · ')}${term.textContent || ''}`);
          review.href = `glossary/index.html#term-${term.dataset.termId}`;
          hint.replaceChildren(review);
        }
      }
      hint.title = hint.textContent || '';
      position();
    };
    document.addEventListener('selectionchange', () => {
      if (!getSelection()?.isCollapsed) hide();
    });
    document.addEventListener('reader-dismiss', hide);
    window.addEventListener('scroll', position, { passive: true });
    window.addEventListener('resize', position);
  }

  function pdfDownloadMenu(): void {
    const releaseBase = 'https://github.com/Maokami/pl-deep-book/releases/download/pdf-latest/';
    const suffix = ko ? 'ko' : 'en';
    const menu = element('details', '', 'pdf-download-menu');
    const summary = element('summary', t('PDF ▾', 'PDF 내려받기 ▾'));
    const list = element('div');
    const entries: ReadonlyArray<readonly [string, string]> = [
      [`deep-book-${suffix}.pdf`, t('Full textbook (43 chapters)', '전권 PDF (43장 합본)')],
      [`deep-book-part1-${suffix}.pdf`, t('Part I · Proof & Induction (W01–W08)', 'Part I · 증명의 기초 (W01–W08)')],
      [`deep-book-part2-${suffix}.pdf`, t('Part II · Core PL Theory (M2–M8)', 'Part II · 핵심 PL 이론 (M2–M8)')],
      [`deep-book-part3-${suffix}.pdf`, t('Part III · Research Track B (TB-1–TB-6)', 'Part III · 심화 연구 트랙 (TB-1–TB-6)')],
    ];
    for (const [file, label] of entries) {
      const a = element('a', `${label} ↗`);
      a.href = releaseBase + file;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.onclick = () => {
        menu.open = false;
      };
      list.append(a);
    }
    menu.append(summary, list);
    document.addEventListener('click', (event) => {
      if (menu.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (menu.open && event.key === 'Escape') {
        menu.open = false;
        summary.focus();
      }
    });
    document.addEventListener('reader-dismiss', () => {
      menu.open = false;
    });
    tools.append(menu);
  }

  commandPalette();
  themeControl();
  readingPosition();
  annotations?.mount(tools, mainEl.querySelector<HTMLElement>('.context-lane'));
  pdfDownloadMenu();
  if (unit) {
    previews();
    if (mainEl.querySelector('.study')) {
      passageActions();
    }
    const print = makeButton(t('Print', '인쇄'));
    print.onclick = () => window.print();
    const label = element('label');
    const expand = element('input', '', 'print-expand');
    expand.type = 'checkbox';
    label.append(expand, t('Include solutions & sources', '해답·출처 포함'));
    tools.append(print, label);
  }
})();
