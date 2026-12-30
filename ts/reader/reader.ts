// Core textbook reader runtime: file: index links, accessible TOC drawer,
// details auto-reveal & print fit, margin/bottom-sheet resolved Q&A cards,
// and 30-day local submission receipts.

if (location.protocol === 'file:') {
  document.addEventListener('DOMContentLoaded', () => {
    for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      const url = new URL(link.href);
      if (url.protocol === 'file:' && url.pathname.endsWith('/')) {
        url.pathname += 'index.html';
        link.href = url.href;
      }
    }
  });
}

// Verso's mobile drawer uses a label and a hidden checkbox.
(() => {
  const toggle = document.getElementById('toggle-toc-click');
  const checkbox = document.getElementById('toggle-toc') as HTMLInputElement | null;
  if (!toggle || !checkbox) return;
  toggle.tabIndex = 0;
  toggle.setAttribute('role', 'button');
  toggle.setAttribute('aria-label', document.documentElement.lang === 'ko' ? '차례' : 'Table of contents');
  toggle.setAttribute('aria-controls', 'toc');
  const sync = (): void => toggle.setAttribute('aria-expanded', String(checkbox.checked));
  sync();
  checkbox.addEventListener('change', sync);
  toggle.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggle.click();
    }
  });
  window.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      !event.defaultPrevented &&
      !document.querySelector('dialog[open]') &&
      checkbox.checked &&
      toggle.getClientRects().length
    ) {
      event.preventDefault();
      toggle.click();
      toggle.focus();
    }
  });
})();

// Keep section IDs, details auto-reveal, edition hash sync, and print scaling intact.
(() => {
  const disclosures = [...document.querySelectorAll<HTMLDetailsElement>('.chapter-appendix, main .reading-detail')];
  const hasStudy = Boolean(document.querySelector('main .study'));
  if (!hasStudy && !disclosures.length) return;

  if (hasStudy) {
    const alternate = document.querySelector<HTMLAnchorElement>('.edition-switch a[hreflang], a.edition-link');
    const updateAlternate = (): void => {
      if (!alternate) return;
      const url = new URL(alternate.href, location.href);
      const question = new URL(location.href).searchParams.get('question');
      if (question) url.searchParams.set('question', question);
      const passage = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
      url.hash = passage?.dataset.currentPassage || location.hash;
      alternate.href = url.href;
    };
    updateAlternate();
    window.addEventListener('hashchange', updateAlternate);
  }

  function reveal(hash: string): void {
    if (!hash) return;
    let id: string;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    if (!id) return;
    let target = document.getElementById(id);
    if (hasStudy && target?.dataset.currentPassage) {
      const current = new URL(location.href);
      current.hash = target.dataset.currentPassage;
      location.replace(current.href);
      return;
    }
    if (hasStudy && !target && id.includes('-p-')) {
      const section = document.getElementById(id.split('-p-')[0]);
      if (section) {
        target = section;
        let notice = document.querySelector<HTMLElement>('.passage-moved');
        if (!notice) {
          notice = document.createElement('p');
          notice.className = 'passage-moved';
          notice.setAttribute('role', 'status');
        }
        notice.textContent =
          document.documentElement.lang === 'ko'
            ? '문단이 변경되어 해당 절의 처음으로 이동했습니다.'
            : 'This passage has changed. The link opens its section.';
        section.after(notice);
        section.scrollIntoView();
      }
    }
    if (target?.closest('details')) {
      for (
        let details = target.closest('details');
        details;
        details = details.parentElement?.closest('details') ?? null
      ) {
        details.open = true;
      }
      target.scrollIntoView();
    }
  }

  reveal(location.hash);
  window.addEventListener('hashchange', () => reveal(location.hash));
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const a = target?.closest<HTMLAnchorElement>('a[href]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.origin === location.origin && url.hash === location.hash) {
      reveal(url.hash);
    }
  });

  const printMedia = matchMedia('print');
  const scaled = new Map<HTMLElement, string | null>();
  let closed: HTMLDetailsElement[] | null = null;

  function fitPrintContent(): void {
    if (!closed || !printMedia.matches) return;
    for (const item of document.querySelectorAll<HTMLElement>(
      '.display-math > .katex, .display-math > math, .math.display > .katex-display, .math.inline > .katex, .table-scroll > table'
    )) {
      const parent = item.parentElement;
      if (!parent) continue;
      const available = parent.clientWidth;
      const width = item.getBoundingClientRect().width;
      if (!available || width <= available + 0.5) continue;
      const factor = (available - 1) / width;
      const rule = item.matches('table') ? `zoom:${factor}` : `transform:scale(${factor})`;
      const style = item.getAttribute('style');
      scaled.set(item, style);
      item.setAttribute('style', `${style || ''};${rule}`);
      if (item.matches('table') && item.getBoundingClientRect().width > available + 0.5) {
        item.style.setProperty('zoom', String((factor * (available - 1)) / item.getBoundingClientRect().width));
      }
    }
  }

  printMedia.addEventListener('change', fitPrintContent);
  window.addEventListener('beforeprint', () => {
    if (closed) return;
    closed = [];
    if (document.querySelector<HTMLInputElement>('.print-expand:checked')) {
      document.documentElement.dataset.printExpand = 'all';
      closed = [...document.querySelectorAll<HTMLDetailsElement>('details:not([open])')];
      for (const d of closed) d.open = true;
    }
    fitPrintContent();
  });
  window.addEventListener('afterprint', () => {
    for (const [item, style] of scaled) {
      if (style === null) item.removeAttribute('style');
      else item.setAttribute('style', style);
    }
    scaled.clear();
    if (closed) {
      for (const d of closed) d.open = false;
    }
    closed = null;
    delete document.documentElement.dataset.printExpand;
  });
})();

// Reader question markers and their shared desktop overlay and mobile sheet.
(() => {
  interface NoteEntry {
    block: HTMLElement;
    target: HTMLElement | null;
    marker: HTMLButtonElement;
    card: HTMLElement;
    close: HTMLButtonElement | null;
    back: HTMLButtonElement | null;
  }

  const isKo = document.documentElement.lang === 'ko';
  const timeFmt =
    typeof Intl !== 'undefined'
      ? new Intl.DateTimeFormat(isKo ? 'ko-KR' : 'en-US', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      : null;
  for (const el of document.querySelectorAll<HTMLTimeElement>('main time.reader-note-time[datetime]')) {
    const attr = el.getAttribute('datetime');
    if (!attr) continue;
    const dt = new Date(attr);
    if (timeFmt && !Number.isNaN(dt.getTime())) el.textContent = timeFmt.format(dt);
  }

  const noteBlocks = [...document.querySelectorAll<HTMLElement>('main .reader-notes[data-notes-for]')];
  if (!noteBlocks.length) return;
  const main = document.querySelector<HTMLElement>('main');
  if (!main) return;
  const mainEl = main;

  const hasPopover = typeof HTMLElement.prototype.showPopover === 'function';
  const entries: NoteEntry[] = noteBlocks
    .map((block) => ({
      block,
      target: block.dataset.notesFor ? document.getElementById(block.dataset.notesFor) : null,
      marker: block.querySelector<HTMLButtonElement>('.reader-note-marker'),
      card: block.querySelector<HTMLElement>('.reader-note-card'),
      close: block.querySelector<HTMLButtonElement>('.reader-note-close'),
      back: block.querySelector<HTMLButtonElement>('.reader-note-return'),
    }))
    .filter((entry): entry is NoteEntry => Boolean(entry.marker && entry.card));
  if (!entries.length) return;

  const desktop = window.matchMedia('(min-width: 1024px)');
  const sheet = window.matchMedia('(max-width: 768px)');
  const viewportInset = 16;
  const markerGap = 8;
  let active: NoteEntry | null = null;

  for (const { card, marker } of entries) {
    card.hidden = true;
    if (hasPopover) card.setAttribute('popover', 'manual');
    marker.hidden = false;
    marker.setAttribute('aria-expanded', 'false');
  }
  mainEl.dataset.readerNotesReady = 'true';

  function positionCard({ marker, card }: NoteEntry): void {
    if (sheet.matches) return;
    const anchor = marker.getBoundingClientRect();
    const bounds = card.getBoundingClientRect();
    const right = document.documentElement.clientWidth - viewportInset;
    const bottom = document.documentElement.clientHeight - viewportInset;
    const left = Math.min(anchor.left, right - bounds.width);
    const below = anchor.bottom + markerGap;
    const above = anchor.top - markerGap - bounds.height;
    const top = below + bounds.height <= bottom || above < viewportInset ? below : above;
    card.style.setProperty('--note-left', `${Math.max(viewportInset, left)}px`);
    card.style.setProperty('--note-top', `${Math.max(viewportInset, Math.min(top, bottom - bounds.height))}px`);
  }

  function closeCard(restoreFocus = false): void {
    if (!active) return;
    const { marker, card, target } = active;
    active = null;
    if (hasPopover && card.hidePopover) card.hidePopover();
    card.hidden = true;
    marker.setAttribute('aria-expanded', 'false');
    target?.classList.remove('reader-note-target-active');
    if (restoreFocus) marker.focus();
  }

  document.addEventListener('reader-dismiss', () => {
    if (active) closeCard();
  });

  function openCard(entry: NoteEntry): void {
    document.dispatchEvent(new Event('reader-dismiss'));
    const { marker, card, target, close } = entry;
    active = entry;
    card.hidden = false;
    if (hasPopover && card.showPopover) card.showPopover();
    marker.setAttribute('aria-expanded', 'true');
    target?.classList.add('reader-note-target-active');
    positionCard(entry);
    close?.focus({ preventScroll: true });
  }

  for (const entry of entries) {
    entry.marker.addEventListener('click', () => {
      if (active === entry) closeCard(true);
      else openCard(entry);
    });
    entry.close?.addEventListener('click', () => closeCard(true));
    entry.back?.addEventListener('click', () => {
      closeCard();
      if (!entry.target) {
        entry.marker.focus();
        return;
      }
      if (!entry.target.hasAttribute('tabindex')) entry.target.tabIndex = -1;
      entry.target.focus({ preventScroll: true });
      entry.target.scrollIntoView({ block: 'center' });
    });
  }

  interface BoxRect {
    left: number;
    right: number;
    top: number;
    bottom: number;
  }

  function overlaps(a: BoxRect, b: BoxRect | DOMRect): boolean {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function layout(): void {
    const occupied: BoxRect[] = [];
    const viewportRight =
      mainEl.querySelector('.content-wrapper > section')?.getBoundingClientRect().right ??
      document.documentElement.clientWidth;
    const code = desktop.matches
      ? [...mainEl.querySelectorAll('pre, .hl.lean.block, .math.display, .display-math')]
      : [];
    for (const entry of entries) {
      const { block, target } = entry;
      const collapsed = block.closest('details:not([open])');
      if (collapsed && active === entry) closeCard();
      block.classList.toggle(
        'is-side',
        desktop.matches && Boolean(target) && !collapsed && !block.closest('table, .table-scroll')
      );
    }
    for (const { block, target, marker } of entries) {
      if (!block.classList.contains('is-side') || !target) continue;
      const targetRect = target.getBoundingClientRect();
      const rect = block.getBoundingClientRect();
      const width = marker.offsetWidth;
      const left = targetRect.right + markerGap;
      const right = left + width;
      const top = targetRect.top;
      const area: BoxRect = { left, right, top, bottom: top + marker.offsetHeight };
      const fits =
        targetRect.width > 0 &&
        right <= viewportRight &&
        !occupied.some((other) => overlaps(area, other)) &&
        !code.some((element) => overlaps(area, element.getBoundingClientRect()));
      block.classList.toggle('is-side', fits);
      if (fits) {
        block.style.setProperty('--marker-left', `${left - rect.left}px`);
        block.style.setProperty('--marker-top', `${top - rect.top}px`);
        occupied.push(area);
      }
    }
    if (active) {
      if (!active.marker.getClientRects().length) closeCard();
      else positionCard(active);
    }
  }

  function openLinkedNote(id: string): boolean {
    const item = document.getElementById(id);
    const entry = item ? entries.find((candidate) => candidate.card.contains(item)) : undefined;
    if (!entry || !item) return false;
    for (let parent = entry.block.parentElement; parent; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
    entry.target?.scrollIntoView({ block: 'center' });
    layout();
    openCard(entry);
    const headerHeight = entry.card.querySelector<HTMLElement>('.reader-note-card-header')?.offsetHeight ?? 0;
    entry.card.scrollTop += item.getBoundingClientRect().top - entry.card.getBoundingClientRect().top - headerHeight;
    return true;
  }

  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-reader-note-link]')) {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const destination = new URL(location.href);
      destination.hash = link.hash;
      destination.searchParams.delete('question');
      if (!openLinkedNote(destination.hash.slice(1))) return;
      event.preventDefault();
      history.pushState(null, '', destination);
    });
  }

  function openLocationNote(): void {
    const legacy = new URL(location.href).searchParams.get('question');
    const id = /^#reader-note-(?:issues|discussions)-[1-9][0-9]*$/.test(location.hash)
      ? location.hash.slice(1)
      : /^[1-9][0-9]*$/.test(legacy || '')
        ? `reader-note-discussions-${legacy}`
        : '';
    if (id) openLinkedNote(id);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !active || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    closeCard(active.block.contains(document.activeElement));
  });

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (
      !active ||
      (target && active.block.contains(target)) ||
      target?.closest('dialog, [data-reader-note-link]') ||
      document.querySelector('dialog[open]')
    ) {
      return;
    }
    closeCard();
  });

  let frame = 0;
  function scheduleLayout(): void {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      layout();
    });
  }

  layout();
  if (document.readyState === 'complete') openLocationNote();
  else window.addEventListener('load', openLocationNote, { once: true });
  window.addEventListener('hashchange', openLocationNote);
  window.addEventListener('resize', scheduleLayout, { passive: true });
  window.addEventListener(
    'scroll',
    () => {
      if (active && !sheet.matches) positionCard(active);
    },
    { passive: true }
  );
  document.addEventListener(
    'toggle',
    (event) => {
      if (event.target instanceof HTMLDetailsElement) scheduleLayout();
    },
    true
  );
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(scheduleLayout);
    observer.observe(mainEl);
    for (const { target } of entries) if (target) observer.observe(target);
  }
  document.fonts?.ready?.then(scheduleLayout);
})();

// Local receipts bridge the time between intake and the next published edition.
(() => {
  interface LocalReceipt {
    number: number;
    url: string;
    title?: string;
    text?: string;
    quote?: string;
    anchor: string;
    chapter: string;
    edition: 'ko' | 'en';
    createdAt: string;
    mode: 'question' | 'correction';
  }

  const panel = document.querySelector<HTMLElement>('.study');
  if (!panel) return;
  const panelEl = panel;
  const ko = document.documentElement.lang === 'ko';
  const edition: 'ko' | 'en' = ko ? 'ko' : 'en';
  const chapter = panelEl.dataset.chapter || panelEl.dataset.session?.toLowerCase() || '';
  if (!chapter) return;
  const prefix = `pl-deep-receipt:${edition}:${chapter}:`;
  const issueRoot = 'https://github.com/Maokami/pl-deep-book/issues/';
  const displayed = new Map<number, HTMLElement>();
  const receiptLifetime = 30 * 24 * 60 * 60 * 1000;

  function hide(number: number): void {
    const card = displayed.get(number);
    if (!card) return;
    const group = card.parentElement;
    card.remove();
    displayed.delete(number);
    if (group && !group.children.length) group.remove();
  }

  function discard(number: number): void {
    try {
      localStorage.removeItem(prefix + number);
    } catch {
      // Ignore storage access failures.
    }
    hide(number);
  }

  function render(receipt: LocalReceipt | null): void {
    if (
      !receipt ||
      receipt.chapter !== chapter ||
      receipt.edition !== edition ||
      !Number.isSafeInteger(receipt.number) ||
      receipt.number < 1 ||
      receipt.url !== issueRoot + receipt.number
    ) {
      return;
    }
    const { number } = receipt;
    const created = Date.parse(receipt.createdAt);
    if (
      !Number.isFinite(created) ||
      Date.now() - created >= receiptLifetime ||
      document.querySelector(`.reader-note-item[data-issue="${number}"], [data-review-source="issues/${number}"]`)
    ) {
      discard(number);
      return;
    }
    if (displayed.has(number)) return;
    let target = receipt.anchor ? document.getElementById(receipt.anchor) : null;
    const aliases = new Set<HTMLElement>();
    while (target?.dataset.currentPassage && !aliases.has(target)) {
      aliases.add(target);
      target = document.getElementById(target.dataset.currentPassage);
    }
    const anchor = target?.id || '';
    let group = [...document.querySelectorAll<HTMLElement>('.reader-local-notes')].find(
      (node) => node.dataset.notesFor === anchor
    );
    if (!group) {
      group = document.createElement('div');
      group.className = 'reader-notes reader-local-notes';
      group.dataset.notesFor = anchor;
      (target?.closest('.table-scroll') || target || panelEl).after(group);
    }
    const card = document.createElement('div');
    card.className = 'reader-local-receipt';
    const link = document.createElement('a');
    link.href = receipt.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const correction = receipt.mode === 'correction';
    const label = ko
      ? correction
        ? '내 정정 · 접수됨'
        : '내 질문 · 접수됨'
      : correction
        ? 'My correction · Received'
        : 'My question · Received';
    link.textContent = `${label} (#${number}) ↗`;
    const summary = document.createElement('p');
    summary.textContent = receipt.title || '';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.className = 'reader-local-receipt-close';
    close.setAttribute('aria-label', ko ? '영수증 숨기기' : 'Hide receipt');
    close.onclick = () => {
      discard(number);
      const destination = target || panelEl.querySelector<HTMLElement>('[data-compose]');
      if (destination) {
        if (destination.tabIndex < 0) destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
      }
    };
    card.append(link, close, summary);
    group.append(card);
    displayed.set(number, card);
  }

  function read(key: string): void {
    try {
      const raw = localStorage.getItem(key);
      if (raw) render(JSON.parse(raw) as LocalReceipt);
    } catch {
      // Ignore malformed receipt JSON.
    }
  }

  document.addEventListener('reader-receipt', (event) => {
    render((event as CustomEvent<LocalReceipt>).detail);
  });
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(prefix)) read(key);
    }
  } catch {
    // Ignore storage enumeration failures.
  }
  window.addEventListener('storage', (event) => {
    if (!event.key?.startsWith(prefix)) return;
    if (event.newValue) read(event.key);
    else hide(Number(event.key.slice(prefix.length)));
  });
})();


// Header quick-search bar (#deep-search) backed by edition search-book.json.
(() => {
  interface SearchPageRow {
    path: string;
    title: string;
    text: string;
  }

  const input = document.getElementById('deep-search') as HTMLInputElement | null;
  const results = document.getElementById('deep-search-results') as HTMLOListElement | null;
  if (!input || !results || !input.form) return;
  const searchInput = input;
  const resultsList = results;
  const searchForm = input.form;

  let catalog: Promise<SearchPageRow[]> | undefined;
  let revision = 0;

  function dismissResults(): void {
    revision += 1;
    resultsList.replaceChildren();
  }

  async function runSearch(): Promise<void> {
    dismissResults();
    const current = revision;
    const query = searchInput.value.trim().toLocaleLowerCase();
    if (!query) return;
    try {
      const indexUrl = new URL(searchInput.dataset.index || 'search-book.json', document.baseURI);
      catalog ??= fetch(indexUrl).then((response) => {
        if (!response.ok) throw new Error(response.statusText);
        return response.json() as Promise<SearchPageRow[]>;
      });
      const pages = await catalog;
      if (current !== revision) return;
      const matches = pages.filter((page) => `${page.title} ${page.text}`.toLocaleLowerCase().includes(query));
      for (const page of matches.slice(0, 12)) {
        const entry = document.createElement('li');
        const a = document.createElement('a');
        a.textContent = page.title;
        a.href = String(new URL(page.path, indexUrl));
        entry.append(a);
        resultsList.append(entry);
      }
      if (!matches.length) {
        resultsList.textContent = document.documentElement.lang === 'ko' ? '검색 결과 없음' : 'No results';
      }
    } catch {
      catalog = undefined;
      if (current === revision) {
        resultsList.textContent =
          document.documentElement.lang === 'ko' ? '검색을 불러오지 못했습니다.' : 'Search is unavailable.';
      }
    }
  }

  searchInput.addEventListener('input', () => void runSearch());
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void runSearch();
  });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') dismissResults();
  });
  searchForm.addEventListener('focusout', (event) => {
    const rel = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    if (rel && !searchForm.contains(rel)) dismissResults();
  });
  document.addEventListener('pointerdown', (event) => {
    const target = event.target instanceof Node ? event.target : null;
    if (target && !searchForm.contains(target)) dismissResults();
  });
  document.addEventListener('reader-dismiss', dismissResults);
})();
