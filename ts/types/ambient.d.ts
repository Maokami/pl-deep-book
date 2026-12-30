declare module 'node:fs/promises' {
  export function readFile(path: string, encoding: 'utf8' | 'utf-8'): Promise<string>;
  export function readFile(path: string): Promise<Uint8Array>;
  export function writeFile(path: string, data: string | Uint8Array, encoding?: 'utf8' | 'utf-8'): Promise<void>;
  export function mkdir(path: string, options?: { recursive?: boolean }): Promise<string | undefined>;
  export function readdir(path: string): Promise<string[]>;
  export function stat(path: string): Promise<{ isFile(): boolean; isDirectory(): boolean; size: number }>;
}

declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string, encoding: 'utf8' | 'utf-8'): string;
  export function writeFileSync(path: string, data: string | Uint8Array, encoding?: 'utf8' | 'utf-8'): void;
  export function mkdirSync(path: string, options?: { recursive?: boolean }): void;
}

declare module 'node:path' {
  export function dirname(p: string): string;
  export function join(...paths: string[]): string;
  export function resolve(...paths: string[]): string;
  export function basename(p: string, ext?: string): string;
  export function relative(from: string, to: string): string;
  export const posix: {
    join(...paths: string[]): string;
    normalize(p: string): string;
    dirname(p: string): string;
    basename(p: string): string;
  };
}

declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string;
}

declare module 'node:crypto' {
  export interface Hash {
    update(data: string | Uint8Array): Hash;
    digest(encoding: 'hex'): string;
  }
  export function createHash(algorithm: string): Hash;
}

declare module 'node:child_process' {
  export interface SpawnSyncReturns {
    status: number | null;
    stdout: string;
    stderr: string;
    error?: Error;
  }
  export function spawnSync(
    command: string,
    args: readonly string[],
    options?: { cwd?: string; encoding?: 'utf8' | 'utf-8'; stdio?: 'pipe' | 'inherit' }
  ): SpawnSyncReturns;
}

declare const process: {
  argv: string[];
  env: Record<string, string | undefined>;
  cwd(): string;
  exit(code?: number): never;
  stderr: { write(chunk: string): boolean };
  stdout: { write(chunk: string): boolean };
};

declare module './vendor/marked.mjs' {
  export interface MarkedToken {
    type: string;
    raw: string;
    text?: string;
    depth?: number;
    lang?: string;
    href?: string;
    title?: string | null;
    tokens?: MarkedToken[];
    anchor?: string;
    [key: string]: unknown;
  }
  export interface LexerInstance {
    inlineTokens(src: string): MarkedToken[];
    blockTokens(src: string): MarkedToken[];
  }
  export interface ParserInstance {
    parse(tokens: MarkedToken[]): string;
    parseInline(tokens: MarkedToken[], renderer?: unknown): string;
  }
  export interface TokenizerThis {
    lexer: LexerInstance;
  }
  export interface RendererThis {
    parser: ParserInstance;
  }
  export interface MarkedExtension {
    name: string;
    level: 'block' | 'inline';
    childTokens?: string[];
    start?(src: string): number;
    tokenizer(this: TokenizerThis, src: string): MarkedToken | undefined;
    renderer(this: RendererThis, token: MarkedToken): string;
  }
  export class TextRenderer {}
  export class Parser {
    constructor(options?: unknown);
    parseInline(tokens: MarkedToken[], renderer?: TextRenderer): string;
  }
  export class Marked {
    defaults: unknown;
    constructor(options?: {
      renderer?: Record<string, (this: RendererThis, token: MarkedToken) => string>;
      extensions?: MarkedExtension[];
    });
    lexer(src: string): MarkedToken[];
    parser(tokens: MarkedToken[]): string;
    walkTokens(tokens: MarkedToken[], callback: (token: MarkedToken) => void): void;
  }
}

declare module './vendor/katex.cjs' {
  class ParseError extends Error {}
  const katex: {
    ParseError: typeof ParseError;
    renderToString(
      tex: string,
      options?: {
        displayMode?: boolean;
        output?: 'html' | 'mathml' | 'htmlAndMathml';
        trust?: boolean;
        maxExpand?: number;
        throwOnError?: boolean;
      }
    ): string;
  };
  export default katex;
}

interface StudyMathAPI {
  typeset(element: HTMLElement, tex: string, displayMode?: boolean): void;
  render(element: HTMLElement, source: string, withLinks?: boolean): string[];
}

interface ReaderCommandItem {
  title: string;
  href?: string;
  open?: () => void;
}

interface ReaderAnnotationsAPI {
  mount(tools: HTMLElement, lane: HTMLElement | null): void;
  note(block: HTMLElement): void;
  commands(query: string): ReaderCommandItem[];
}

interface TurnstileAPI {
  render(
    container: HTMLElement | null,
    options: {
      sitekey: string;
      action?: string;
      language?: string;
      size?: 'normal' | 'compact';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

interface Window {
  katex?: {
    render(
      tex: string,
      element: HTMLElement,
      options?: { displayMode?: boolean; throwOnError?: boolean; trust?: boolean; maxSize?: number }
    ): void;
  };
  studyMath?: StudyMathAPI;
  readerAnnotations?: ReaderAnnotationsAPI;
  turnstile?: TurnstileAPI;
}

interface HTMLElement {
  showPopover?(): void;
  hidePopover?(): void;
}
