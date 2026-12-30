// Typeset inline/display math previews for composer, term popovers, and xref cards.
// Uses window.katex when available and falls back to clean Unicode math formatting
// when the edition uses build-time native MathML without shipping runtime KaTeX.
(() => {
  const TEX_SYMBOLS: ReadonlyArray<readonly [RegExp, string]> = [
    [/\\Longleftrightarrow|\\iff/g, '⇔'],
    [/\\Longrightarrow|\\Rightarrow/g, '⇒'],
    [/\\longrightarrow|\\rightarrow|\\to\b/g, '→'],
    [/\\longleftarrow|\\leftarrow/g, '←'],
    [/\\mapsto/g, '↦'],
    [/\\Downarrow/g, '⇓'],
    [/\\vdash/g, '⊢'],
    [/\\models/g, '⊨'],
    [/\\forall\b/g, '∀'],
    [/\\exists\b/g, '∃'],
    [/\\in\b/g, '∈'],
    [/\\notin\b/g, '∉'],
    [/\\subseteq/g, '⊆'],
    [/\\sqsubseteq/g, '⊑'],
    [/\\sqcup/g, '⊔'],
    [/\\cup\b/g, '∪'],
    [/\\cap\b/g, '∩'],
    [/\\uplus/g, '⊎'],
    [/\\emptyset|\\varnothing/g, '∅'],
    [/\\land\b|\\wedge\b/g, '∧'],
    [/\\lor\b|\\vee\b/g, '∨'],
    [/\\neg\b|\\lnot\b/g, '¬'],
    [/\\bot\b/g, '⊥'],
    [/\\top\b/g, '⊤'],
    [/\\le\b|\\leq\b/g, '≤'],
    [/\\ge\b|\\geq\b/g, '≥'],
    [/\\ne\b|\\neq\b/g, '≠'],
    [/\\equiv/g, '≡'],
    [/\\approx/g, '≈'],
    [/\\simeq/g, '≃'],
    [/\\times\b/g, '×'],
    [/\\circ\b/g, '∘'],
    [/\\ast\b|\\star\b/g, '∗'],
    [/\\lambda\b/g, 'λ'],
    [/\\alpha\b/g, 'α'],
    [/\\beta\b/g, 'β'],
    [/\\gamma\b/g, 'γ'],
    [/\\delta\b/g, 'δ'],
    [/\\eta\b/g, 'η'],
    [/\\iota\b/g, 'ι'],
    [/\\kappa\b/g, 'κ'],
    [/\\mu\b/g, 'μ'],
    [/\\rho\b/g, 'ρ'],
    [/\\sigma\b/g, 'σ'],
    [/\\tau\b/g, 'τ'],
    [/\\phi\b|\\varphi\b/g, 'φ'],
    [/\\psi\b/g, 'ψ'],
    [/\\omega\b/g, 'ω'],
    [/\\Gamma\b/g, 'Γ'],
    [/\\Delta\b/g, 'Δ'],
    [/\\Sigma\b/g, 'Σ'],
    [/\\Pi\b/g, 'Π'],
    [/\\Omega\b/g, 'Ω'],
    [/\\langle/g, '⟨'],
    [/\\rangle/g, '⟩'],
    [/\\llbracket/g, '⟦'],
    [/\\rrbracket/g, '⟧'],
    [/\\,/g, ' '],
    [/\\;/g, ' '],
    [/\\quad|\\qquad/g, '  '],
    [/\\mathsf\{([^{}]*)\}|\\mathrm\{([^{}]*)\}|\\text\{([^{}]*)\}/g, '$1$2$3'],
  ];

  function formatUnicodeMath(tex: string): string {
    let out = tex.trim();
    for (const [pattern, replacement] of TEX_SYMBOLS) {
      out = out.replace(pattern, replacement);
    }
    return out;
  }

  function typeset(element: HTMLElement, tex: string, displayMode = false): void {
    if (window.katex) {
      try {
        window.katex.render(tex, element, { displayMode, throwOnError: true, trust: false, maxSize: 10 });
        return;
      } catch {
        // Fall through to clean readable fallback.
      }
    }
    const code = document.createElement('code');
    code.className = displayMode ? 'math display' : 'math inline';
    code.textContent = formatUnicodeMath(tex);
    code.title = tex;
    element.replaceChildren(code);
  }

  function render(element: HTMLElement, source: string, withLinks = false): string[] {
    const formulas: string[] = [];
    const nodes = document.createDocumentFragment();
    function addText(text: string): void {
      if (!withLinks) {
        nodes.append(text);
        return;
      }
      for (const part of text.split(/(https?:\/\/[^\s<>]+)/g)) {
        if (/^https?:\/\//.test(part)) {
          const a = document.createElement('a');
          a.href = part;
          a.textContent = part;
          nodes.append(a);
        } else {
          nodes.append(part);
        }
      }
    }
    const tokens = /```[\s\S]*?(?:```|$)|`[^`\n]*`|\\\$|\$\$([\s\S]+?)\$\$|\$(?![\s$])((?:\\.|[^$\\\n])+?)(?<!\s)\$(?!\d)/g;
    let last = 0;
    for (const match of source.matchAll(tokens)) {
      const idx = match.index ?? 0;
      addText(source.slice(last, idx));
      const tex = match[1] ?? match[2];
      if (tex === undefined) {
        nodes.append(match[0]);
      } else {
        const span = document.createElement('span');
        typeset(span, tex, match[1] !== undefined);
        nodes.append(span);
        formulas.push(tex);
      }
      last = idx + match[0].length;
    }
    addText(source.slice(last));
    element.replaceChildren(nodes);
    return [...new Set(formulas)];
  }

  window.studyMath = { typeset, render };
})();
