"use strict";
(() => {
  // ts/reader/lean-playground.ts
  (() => {
    const root = document.documentElement;
    const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");
    const forcedMedia = window.matchMedia("(forced-colors: active)");
    function syncTheme() {
      let mode = "system";
      try {
        const raw = localStorage.getItem("pl-reader:theme");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed === "light" || parsed === "dark" || parsed === "system") mode = parsed;
        } else {
          const legacy = localStorage.getItem("pl-deep-book-theme");
          if (legacy === "light" || legacy === "dark") mode = legacy;
        }
      } catch {
      }
      const enabled = !forcedMedia.matches && (mode === "dark" || mode === "system" && darkMedia.matches);
      root.toggleAttribute("data-textbook-dark", enabled);
    }
    syncTheme();
    darkMedia.addEventListener("change", syncTheme);
    forcedMedia.addEventListener("change", syncTheme);
    window.addEventListener("storage", syncTheme);
    const code = document.querySelector("main pre code");
    if (!code) return;
    const badge = document.querySelector(".lean-target-badge");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function highlightTarget(smooth) {
      if (!code) return;
      for (const active of code.querySelectorAll(".lean-target-active")) {
        active.classList.remove("lean-target-active");
      }
      let id = "";
      try {
        id = decodeURIComponent(location.hash.replace(/^#/, ""));
      } catch {
        id = "";
      }
      if (!id) {
        if (badge) {
          badge.hidden = true;
          badge.textContent = "";
        }
        return;
      }
      const target = document.getElementById(id);
      if (!target || !code.contains(target)) {
        if (badge) {
          badge.hidden = true;
          badge.textContent = "";
        }
        return;
      }
      target.classList.add("lean-target-active");
      if (!target.hasAttribute("tabindex")) {
        target.tabIndex = -1;
      }
      if (badge) {
        badge.textContent = `#${id}`;
        badge.hidden = false;
      }
      if (typeof target.scrollIntoView === "function") {
        target.scrollIntoView({
          block: "center",
          behavior: smooth && !reducedMotion ? "smooth" : "auto"
        });
      }
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => highlightTarget(false));
    } else {
      highlightTarget(false);
    }
    window.addEventListener("hashchange", () => highlightTarget(true));
  })();
})();
