declare class ParseError extends Error {}

declare const katex: {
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

export = katex;
