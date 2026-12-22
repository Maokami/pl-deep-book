(() => {
  const theme = document.getElementById("deep-theme");
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} },
  };
  const themeKey = "pl-deep-book-theme";
  function applyTheme(value) {
    document.documentElement.dataset.deepTheme = value;
    document.documentElement.toggleAttribute("data-textbook-dark", value === "dark");
    theme?.setAttribute("aria-pressed", String(value === "dark"));
  }
  applyTheme(storage.get(themeKey) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  theme?.addEventListener("click", () => {
    const value = document.documentElement.dataset.deepTheme === "dark" ? "light" : "dark";
    storage.set(themeKey, value);
    applyTheme(value);
  });

  const input = document.getElementById("deep-search");
  const results = document.getElementById("deep-search-results");
  let catalog;
  let revision = 0;
  function dismissResults() {
    revision += 1;
    results.replaceChildren();
  }
  async function search() {
    dismissResults();
    const current = revision;
    const query = input.value.trim().toLocaleLowerCase();
    if (!query) return;
    try {
      const index = new URL(input.dataset.index, document.baseURI);
      catalog ??= fetch(index).then(response => {
        if (!response.ok) throw Error(response.statusText);
        return response.json();
      });
      const pages = await catalog;
      if (current !== revision) return;
      const matches = pages.filter(page => (page.title + " " + page.text).toLocaleLowerCase().includes(query));
      for (const page of matches.slice(0, 12)) {
        const entry = document.createElement("li");
        const link = document.createElement("a");
        link.textContent = page.title;
        link.href = new URL(page.path, index);
        entry.append(link);
        results.append(entry);
      }
      if (!matches.length) results.textContent = document.documentElement.lang === "ko" ? "검색 결과 없음" : "No results";
    } catch {
      catalog = undefined;
      if (current === revision) {
        results.textContent = document.documentElement.lang === "ko" ? "검색을 불러오지 못했습니다." : "Search is unavailable.";
      }
    }
  }
  if (input && results) {
    input.addEventListener("input", search);
    input.form.addEventListener("submit", event => {
      event.preventDefault();
      void search();
    });
    input.form.addEventListener("keydown", event => {
      if (event.key === "Escape") dismissResults();
    });
    input.form.addEventListener("focusout", event => {
      if (event.relatedTarget && !input.form.contains(event.relatedTarget)) dismissResults();
    });
    // Pointer dismissal keeps clicks inside the form independent of browser focus behavior.
    document.addEventListener("pointerdown", event => {
      if (!input.form.contains(event.target)) dismissResults();
    });
  }

  for (const entry of document.querySelectorAll("input[data-study-check], textarea[data-study-check]")) {
    const key = "pl-deep-book-progress-" + entry.dataset.studyCheck;
    if (entry.type === "checkbox") entry.checked = storage.get(key) === "true";
    else entry.value = storage.get(key) || "";
    entry.addEventListener("input", () => storage.set(key, entry.type === "checkbox" ? entry.checked : entry.value));
  }
})();
