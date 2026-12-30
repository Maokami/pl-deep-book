/**
 * Accessible Bilingual SVG Diagrams v2 Design System (.dv2, 680-unit grid).
 * Matches Programming Languages' Diagrams/Style.lean visual grammar:
 * - Pretendard Variable + JuliaMono webfonts
 * - Contrast >= 4.5:1 across light, dark (html[data-textbook-dark]), @media print, and (forced-colors: active)
 * - Zero-JS interactive CSS :has(:checked) radio steppers (.pl-trace)
 */

export const DV2_STYLES = `<style>
@font-face{font-family:'Pretendard Variable';src:url('static/fonts/PretendardVariable.woff2') format('woff2');font-weight:100 900;font-display:swap}
@font-face{font-family:JuliaMono;src:url('static/fonts/JuliaMono-Regular.woff2') format('woff2');font-display:swap}
.pl-figure:has(.dv2) {
  --dv-label:'Pretendard Variable',Pretendard,var(--verso-structure-font-family,system-ui,-apple-system,sans-serif);
  --dv-code:'JuliaMono',var(--verso-code-font-family,ui-monospace,SFMono-Regular,Menlo,monospace);
  margin-inline:0;
}
.dv2 {
  --paper:var(--syn-panel-bg,#fff); --ink:var(--syn-ink,#1f2933);
  --teal:var(--syn-accent,#1d5046); --rust:var(--fig-warn,#974506);
  --line:var(--fig-border,#c9d8d3); --edge:var(--syn-edge,#617681);
  --mist:var(--fig-surface,#f5f8fa); --mint:#e2f3ee; --sand:#fff0dc;
  --change:#bdebd9;
}
@media screen {
  .pl-figure .dv2-scroll {
    min-width:0;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch
  }
  .pl-figure .dv2-scroll:focus-visible {outline:2px solid var(--fig-accent,#1d5046);outline-offset:2px}
  .pl-figure .dv2-scroll > svg.dv2 {min-width:560px}
  html[data-textbook-dark] .dv2 {
    --mint:#163f3b; --sand:#493327; --edge:#a5bec7; --change:#16534b;
  }
}
.dv2 text {text-anchor:middle;fill:var(--ink);font:550 13.5px var(--dv-label)}
.dv2 .heading {text-anchor:start;font-weight:720;font-size:14.5px}
.dv2 .start {text-anchor:start}
.dv2 .code {font:13.2px var(--dv-code)}
.dv2 .formula {font-family:var(--dv-code)}
.dv2 .small {font-size:12px}
.dv2 .key {font-weight:700;font-size:14.5px}
.dv2 .good {fill:var(--teal);font-weight:700}
.dv2 .bad {fill:var(--rust);font-weight:700}
.dv2 .paper {fill:var(--paper);stroke:var(--line)}
.dv2 .soft {fill:var(--mist);stroke:var(--line)}
.dv2 .positive {fill:var(--mint);stroke:var(--teal)}
.dv2 .negative {fill:var(--sand);stroke:var(--rust)}
.dv2 .band {fill:var(--mint)}
.dv2 .warning {fill:var(--sand)}
.dv2 .change {fill:var(--change);stroke:var(--teal)}
.dv2 .edge,.dv2 .arrow,.dv2 .warn-arrow,.dv2 .divider {fill:none;stroke:var(--edge);stroke-width:1.5;stroke-linejoin:round}
.dv2 .arrow {stroke:var(--teal);stroke-width:1.8}
.dv2 .warn-arrow {stroke:var(--rust);stroke-width:1.8;stroke-dasharray:5 3}
.dv2 .tip {fill:var(--teal)}
.dv2 .warn-tip {fill:var(--rust)}
.dv2 .divider {stroke:var(--line);stroke-dasharray:4 4}
.pl-figure:has(.dv2) figcaption {margin-top:.6rem}
.pl-figure .pl-trace {
  min-width:0;margin:.7rem 0 0;padding:.6rem;border:1px solid var(--fig-border,#c9d8d3);
  border-radius:10px;background:var(--fig-panel,#fff);font-family:var(--dv-label)
}
.pl-figure .pl-trace legend {font-weight:650;color:var(--fig-accent,#1d5046);padding-inline:.35rem}
.pl-trace-options {display:flex;flex-wrap:wrap;gap:.35rem}
.pl-trace-options > label {
  display:flex;align-items:center;justify-content:center;gap:.25rem;cursor:pointer;
  min-height:44px;min-width:44px;padding-inline:.55rem;border-radius:8px;
  background:var(--fig-surface,#f5f8fa);accent-color:var(--fig-accent,#1d5046);
  font-size:.88rem
}
.pl-trace-options > label:has(:checked) {outline:2px solid var(--fig-accent,#1d5046);font-weight:700}
.pl-trace-options > div {
  order:1;flex:1 0 100%;min-width:0;margin-top:.25rem;background:var(--fig-surface,#f5f8fa);
  padding:.65rem .75rem;border-radius:8px;box-sizing:border-box;overflow-wrap:anywhere;
  font: .9rem/1.6 var(--dv-code)
}
@supports selector(label:has(:checked)) {
  .pl-trace-options > label:not(:has(:checked)) + div {display:none}
}
@media print {
  .pl-figure .dv2-scroll, .pl-figure .dv2-scroll > svg.dv2 {
    min-width:0;width:100%;overflow:visible
  }
  .pl-figure .pl-trace {display:none}
  .dv2 {
    --paper:white; --mist:white; --ink:#101820; --teal:#123f38; --rust:#712c05;
    --line:#647580; --edge:#354752; --mint:#e5f3ef; --sand:#fff2e2; --change:#d4eee6;
  }
}
@media (forced-colors:active) {
  html .pl-figure .dv2 {
    --paper:Canvas; --mist:Canvas; --mint:Canvas; --sand:Canvas; --change:Canvas;
    --ink:CanvasText; --teal:CanvasText; --rust:CanvasText; --line:CanvasText; --edge:CanvasText;
  }
  .dv2 .negative {stroke-dasharray:5 3}
}
</style>`;

export function xmlEscape(raw: string): string {
  return raw.replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] ?? ch)
  );
}

export function diagram(
  scope: string,
  height: number,
  title: string,
  desc: string,
  body: string,
  syntaxTree = false
): string {
  const stem = syntaxTree ? `${scope}-fig` : scope;
  const classes = syntaxTree ? 'syntax-diagram dv2' : 'dv2';
  return (
    `<div class="dv2-scroll" role="region" tabindex="0" aria-labelledby="${stem}-title">` +
    `<svg class="${classes}" viewBox="0 0 680 ${height}" role="img" aria-labelledby="${stem}-title ${stem}-desc" xmlns="http://www.w3.org/2000/svg">` +
    `<title id="${stem}-title">${xmlEscape(title)}</title>` +
    `<desc id="${stem}-desc">${xmlEscape(desc)}</desc>` +
    `<defs>` +
    `<marker id="${scope}-arrow" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="10" markerHeight="10" orient="auto">` +
    `<path d="M0 0 L10 5 L0 10 L2 5 Z" class="tip"/></marker>` +
    `<marker id="${scope}-warn" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="10" markerHeight="10" orient="auto">` +
    `<path d="M0 0 L10 5 L0 10 L2 5 Z" class="warn-tip"/></marker>` +
    `</defs>` +
    DV2_STYLES +
    body +
    `</svg></div>`
  );
}

export function formula(markup: string): string {
  return `<tspan class="formula">${xmlEscape(markup)}</tspan>`;
}

export function labelAt(x: number, y: number, markup: string, kind = 'code'): string {
  return `<text x="${x}" y="${y + 5}" class="${kind}">${markup}</text>`;
}

export function textAt(x: number, y: number, plain: string, kind = 'code'): string {
  return labelAt(x, y, xmlEscape(plain), kind);
}

export function stateBox(
  x: number,
  y: number,
  width: number,
  height: number,
  tone = 'paper',
  radius = 8
): string {
  return `<rect x="${Math.round(x - width / 2)}" y="${Math.round(y - height / 2)}" width="${width}" height="${height}" rx="${radius}" class="${tone}"/>`;
}

export function edge(path: string, kind = 'edge'): string {
  return `<path d="${path}" class="${kind}"/>`;
}

export function curvedArrow(scope: string, path: string, warn = false): string {
  const cls = warn ? 'warn-arrow' : 'arrow';
  const marker = warn ? `${scope}-warn` : `${scope}-arrow`;
  return `<path d="${path}" class="${cls}" marker-end="url(#${marker})"/>`;
}

export function badgePill(
  x: number,
  y: number,
  width: number,
  value: string,
  tone = 'positive',
  kind = 'code good'
): string {
  return stateBox(x, y, width, 28, tone, 14) + textAt(x, y, value, kind);
}

export function labeledArrow(
  scope: string,
  left: number,
  right: number,
  y: number,
  width: number,
  value: string
): string {
  const dir = left <= right ? `M${left} ${y} H${right}` : `M${left} ${y} H${right}`;
  return curvedArrow(scope, dir) + badgePill(Math.round((left + right) / 2), y - 21, width, value, 'soft', 'code small');
}

export function opNode(x: number, y: number, op: string, width = 68): string {
  return badgePill(x, y, width, op, 'positive', 'code key good');
}

export function leafNode(x: number, y: number, value: string, width = 88): string {
  return stateBox(x, y, width, 28, 'soft') + textAt(x, y, value);
}

export function stateChip(x: number, y: number, width: number, binding: string): string {
  return stateBox(x, y, width, 26, 'change', 6) + textAt(x, y, binding, 'code good');
}

export function verdict(x: number, y: number, width: number, ok: boolean, value: string): string {
  return ok
    ? badgePill(x, y, width, `✓ ${value}`, 'positive', 'key formula good')
    : badgePill(x, y, width, `✗ ${value}`, 'negative', 'key formula bad');
}

export function panelCard(
  x: number,
  y: number,
  width: number,
  height: number,
  step: number | string,
  title: string,
  warning = false
): string {
  const tone = warning ? 'warning' : 'band';
  const ink = warning ? 'bad' : 'good';
  return (
    stateBox(x + width / 2, y + height / 2, width, height, 'paper', 10) +
    edge(`M${x + 1} ${y + 40} v-30 q0 -9 9 -9 h${width - 20} q9 0 9 9 v30 Z`, tone) +
    `<circle cx="${x + 24}" cy="${y + 20}" r="13" class="paper"/>` +
    textAt(x + 24, y + 20, String(step), ink) +
    textAt(x + 46, y + 20, title, `heading ${ink}`)
  );
}

export function traceChoices(
  name: string,
  legend: string,
  steps: ReadonlyArray<readonly [string, string]>
): string {
  const options = steps
    .map(([label, content], i) => {
      const checked = i === 0 ? ' checked' : '';
      return (
        `<label><input type="radio" name="${xmlEscape(name)}"${checked}/>${xmlEscape(label)}</label>` +
        `<div aria-live="polite">${xmlEscape(content)}</div>`
      );
    })
    .join('');
  return `<fieldset class="pl-trace"><legend>${xmlEscape(legend)}</legend><div class="pl-trace-options">${options}</div></fieldset>`;
}
