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
