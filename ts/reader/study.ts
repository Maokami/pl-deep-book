// Passage selection bar, accessible passage picker, and local device bookmarks.
// Supports both native MathML (<math><semantics><annotation>) and KaTeX (.katex).
(() => {
  interface SelectedPassage {
    id: string;
    passage: string;
    quote: string;
  }

  const panel = document.querySelector<HTMLElement>('main .study');
  if (!panel) return;
  const panelEl = panel;
  const chapter = panelEl.dataset.chapter || panelEl.dataset.session?.toLowerCase() || '';
  const chapterSlug = panelEl.dataset.slug || `chapter-${chapter}`;
  const korean = document.documentElement.lang === 'ko';
  const t = (en: string, ko: string): string => (korean ? ko : en);
  const edition = korean ? 'ko/' : '';
  const main = panelEl.closest('main');
  if (!main) return;
  const mainEl = main;

  const url = new URL(location.href);
  url.searchParams.delete('question');
  url.searchParams.delete('note');
  const headings = [...mainEl.querySelectorAll<HTMLElement>('h1[id],h2[id],h3[id]')].filter(
    (h) => !panelEl.contains(h)
  );
  const link = (text: string, href: string): HTMLAnchorElement =>
    Object.assign(document.createElement('a'), { textContent: text, href });

  function sectionAt(node: Node): HTMLElement {
    return (
      headings
        .filter((h) => h.contains(node) || Boolean(h.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING))
        .pop() || headings[0]
    );
  }

  const key = `pl-deep-study-notes:${edition}${chapter}`;
  const saved = panelEl.querySelector<HTMLElement>('.saved div');
  let notes: SelectedPassage[] = [];
  try {
    const raw = localStorage.getItem(key);
    if (raw) notes = JSON.parse(raw) as SelectedPassage[];
  } catch {
    notes = [];
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const status = document.createElement('div');
  status.className = 'passage-status';
  status.setAttribute('role', 'status');

  function announce(text: string): void {
    clearTimeout(timer);
    status.textContent = text;
    timer = setTimeout(() => {
      status.textContent = '';
    }, 5500);
  }

  function draw(): void {
    if (!saved) return;
    saved.replaceChildren();
    const details = saved.closest('details');
    if (details) {
      details.hidden = !notes.length;
      const summary = details.querySelector('summary');
      if (summary) {
        summary.textContent = `${t('Saved on this device (', '이 기기에 저장한 문단 (')}${notes.length})`;
      }
    }
    if (!notes.length) {
      saved.textContent = t(
        'Select a passage to save it on this device.',
        '이 기기에 저장할 문단을 선택하세요.'
      );
    }
    for (const [i, note] of notes.entries()) {
      const row = document.createElement('p');
      const remove = Object.assign(document.createElement('button'), {
        textContent: t('Remove', '삭제'),
        type: 'button' as const,
      });
      remove.onclick = () => {
        persist(notes.filter((_, j) => j !== i));
      };
      const u = new URL(url);
      u.hash = note.passage || note.id;
      row.append(link(note.quote, u.href), ' ', remove);
      saved.append(row);
    }
  }

  function persist(next: SelectedPassage[]): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      notes = next;
      draw();
      return true;
    } catch {
      announce(t('This browser could not save the reading note.', '이 브라우저에서 문단을 저장하지 못했습니다.'));
      return false;
    }
  }

  draw();

  const menu = document.createElement('div');
  menu.className = 'study-selection';
  menu.hidden = true;
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', t('Share selected passage', '선택한 문단 공유'));
  const makeButton = (label: string): HTMLButtonElement =>
    Object.assign(document.createElement('button'), { type: 'button' as const, textContent: label });
  const copy = link(korean ? '문단 링크 복사' : 'Copy passage link', '#');
  const ask = makeButton(t('Ask a question', '질문 남기기'));
  const propose = makeButton(t('Suggest a correction', '정정 제안'));
  const save = makeButton(korean ? '이 기기에 저장' : 'Save on this device');
  const close = makeButton(korean ? '닫기' : 'Close');
  menu.append(copy, ask, propose, save, close);
  document.body.append(menu, status);

  let selected: SelectedPassage | undefined;
  let trigger: HTMLElement | null = null;

  async function writeClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return (
        window.prompt(
          t('Copy the text below, then choose OK.', '아래 내용을 복사한 뒤 확인을 누르세요.'),
          text
        ) !== null
      );
    }
  }

  function hide(): void {
    menu.hidden = true;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = null;
  }

  copy.onclick = async (event) => {
    event.preventDefault();
    if (await writeClipboard(copy.href)) {
      hide();
      announce(t('Passage link copied.', '문단 링크를 복사했습니다.'));
    }
  };

  for (const [control, mode] of [
    [ask, 'question'],
    [propose, 'correction'],
  ] as const) {
    control.onclick = (event) => {
      event.preventDefault();
      hide();
      panelEl.dispatchEvent(new CustomEvent('compose', { detail: { mode, selected } }));
    };
  }

  save.onclick = () => {
    if (!selected) return;
    const current = selected;
    const exists = notes.some((note) => note.passage === current.passage && note.quote === current.quote);
    if (!exists && !persist([...notes, current])) return;
    hide();
    announce(
      exists
        ? t('Already saved on this device.', '이미 이 기기에 저장한 문단입니다.')
        : t('Passage saved on this device.', '이 기기에 문단을 저장했습니다.')
    );
  };
  close.onclick = hide;

  function choose(block: HTMLElement, quote: string): void {
    status.textContent = '';
    const h = sectionAt(block);
    selected = { id: h?.id || '', passage: block.id, quote };
    const u = new URL(`https://maokami.github.io/pl-deep-book/${edition}${chapterSlug}/`);
    u.hash = block.id;
    copy.href = u.href;
    menu.hidden = false;
  }

  function blockOf(node: Node | null): HTMLElement | null {
    if (!node) return null;
    const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
    return el?.closest<HTMLElement>('[data-passage]') ?? null;
  }

  function quoteOf(fragment: DocumentFragment | HTMLElement): string {
    for (const math of fragment.querySelectorAll('.katex, math')) {
      if (!math.isConnected && !fragment.contains(math)) continue;
      const tex = math.querySelector('annotation')?.textContent;
      if (tex) math.replaceWith(`$${tex}$`);
    }
    for (const br of fragment.querySelectorAll('br')) br.replaceWith('\n');
    for (const block of fragment.querySelectorAll('p,pre,li')) block.append('\n');
    return (fragment.textContent || '').trim();
  }

  function formulaAt(node: Node | null): Element | null {
    if (!node) return null;
    const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
    return el?.closest('.katex, math') ?? null;
  }

  function selectionChanged(): void {
    const sel = getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) {
      if (!trigger && !menu.matches(':focus-within,:hover')) menu.hidden = true;
      return;
    }
    const range = sel.getRangeAt(0).cloneRange();
    const firstMath = formulaAt(range.startContainer);
    const lastMath = formulaAt(range.endContainer);
    if (firstMath) range.setStartBefore(firstMath);
    if (lastMath) range.setEndAfter(lastMath);
    const block = blockOf(range.startContainer);
    if (!block || !blockOf(range.endContainer)) {
      if (!trigger) menu.hidden = true;
      return;
    }
    const quote = quoteOf(range.cloneContents());
    if (quote) {
      trigger = null;
      choose(block, quote);
    }
  }

  document.addEventListener('selectionchange', selectionChanged);

  const picker = panelEl.querySelector<HTMLButtonElement>('.passage-picker');
  const blocks = [...mainEl.querySelectorAll<HTMLElement>('[data-passage]')];
  let picking = false;

  function stopPicking(): void {
    picking = false;
    mainEl.classList.remove('picking-passage');
    for (const block of blocks) block.removeAttribute('tabindex');
  }

  panelEl.addEventListener('passage-action', (event) => {
    const { block, action } = (event as CustomEvent<{ block: HTMLElement; action: 'ask' | 'copy' }>).detail;
    if (picking || !blocks.includes(block)) return;
    block.tabIndex = -1;
    trigger = block;
    choose(block, quoteOf(block.cloneNode(true) as HTMLElement));
    if (action === 'copy') copy.click();
    else ask.focus({ preventScroll: true });
  });

  if (picker && blocks.length) {
    picker.hidden = false;
    picker.onclick = () => {
      document.dispatchEvent(new Event('reader-dismiss'));
      picking = true;
      mainEl.classList.add('picking-passage');
      for (const block of blocks) block.tabIndex = 0;
      blocks[0]?.focus();
      announce(
        t(
          'Choose a passage. Use Tab and Enter, or tap a paragraph. Escape cancels.',
          '문단을 누르거나 Tab으로 이동해 Enter를 누르세요. Esc로 취소합니다.'
        )
      );
    };
  }

  function pick(event: MouseEvent | KeyboardEvent): void {
    if (!picking || (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ')) return;
    const block = blockOf(event.target instanceof Node ? event.target : null);
    if (!block) return;
    event.preventDefault();
    stopPicking();
    block.tabIndex = -1;
    trigger = block;
    choose(block, quoteOf(block.cloneNode(true) as HTMLElement));
    copy.focus({ preventScroll: true });
  }

  mainEl.addEventListener('click', pick, true);
  mainEl.addEventListener('keydown', pick);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
      if (picking) {
        stopPicking();
        status.textContent = '';
        picker?.focus();
      }
      if (!menu.hidden) hide();
    }
  });
})();
