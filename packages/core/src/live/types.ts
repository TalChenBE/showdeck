/** Live editing: what a framework plugin's live transform gets and returns. */

/** Helpers the runner gives a live transform. */
export interface LiveTools {
  /** TypeScript and JSX to plain JavaScript (sucrase). JSX uses the automatic runtime. */
  transpile(code: string, options: { typescript?: boolean; jsx?: boolean }): string;
  /**
   * Evaluates JavaScript as an ES module and returns its namespace. Its imports must be
   * modules the editor allows (`live.modules`, the framework's `liveModules`) or relative
   * imports the original deck already had; anything else throws a `LiveImportError`.
   */
  evaluate(code: string): Promise<Record<string, unknown>>;
  /** Imports one allowed specifier (bare or relative to the deck), e.g. a `<script src>`. */
  import(specifier: string): Promise<Record<string, unknown>>;
}

/** Edited source in, the module the kind's renderer expects out. */
export type LiveTransform = (code: string, tools: LiveTools) => Promise<unknown>;

/** A transpile error with a position in the edited code. */
export class LiveSyntaxError extends Error {
  readonly line: number | undefined;
  readonly column: number | undefined;
  constructor(message: string, line?: number, column?: number) {
    super(message);
    this.name = 'LiveSyntaxError';
    this.line = line;
    this.column = column;
  }
}

/** An import the live editor does not provide. */
export class LiveImportError extends Error {
  constructor(specifier: string, allowed: readonly string[]) {
    super(
      `"${specifier}" is not available in the live editor. Available: ${allowed.length ? allowed.join(', ') : 'none'}. Add packages to live.modules in the Showdeck config.`,
    );
    this.name = 'LiveImportError';
  }
}
