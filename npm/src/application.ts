import { rmSync } from 'node:fs';
import { dirname as parent, resolve, sep } from 'node:path';
import { glob } from './glob.ts';
import type { Output } from './streams.ts';

export class InvalidModeError extends Error {}
export class RootDirnameError extends Error {}
export class InvalidPatternError extends Error {}

/** A `..` part, on its own or inside of braces. */
const PARENT = /(?:^|[/\\{,])\.\.(?:[/\\},]|$)/;

export interface ApplicationOptions {
  /** Directory tree to clean. */
  dirname?: string;
  /** Glob the files have to match, at any depth. */
  pattern?: string;
  /** `d` for a dry run, `e` to delete. */
  mode?: string;
  /** Receives the progress log. */
  io?: Output;
}

/**
 * Deletes files in a directory tree matching a glob pattern, with a dry-run
 * mode that prints what would be removed without touching the filesystem.
 */
export class Application {
  readonly #dirname: string;
  readonly #pattern: string;
  readonly #mode: string;
  readonly #io: Output;
  #files: string[] | undefined;

  static run(options: ApplicationOptions = {}): void {
    const application = new Application(options);
    application.validateMode();
    application.validateDirname();
    application.validatePattern();
    application.run();
  }

  constructor({ dirname = '.', pattern = '*', mode = 'd', io = process.stdout }: ApplicationOptions = {}) {
    this.#dirname = dirname;
    this.#pattern = pattern;
    this.#mode = mode;
    this.#io = io;
  }

  validateMode(): void {
    if (this.#mode === 'd' || this.#mode === 'e') return;

    throw new InvalidModeError(`${this.#mode} is invalid mode. Provide either \`d\`(default) or \`e\`.`);
  }

  /** Refuses filesystem roots (`/`, `C:/`, ...) so a stray `file-clean` can never sweep an entire drive. */
  validateDirname(): void {
    const path = resolve(this.#dirname);
    if (parent(path) !== path) return;

    throw new RootDirnameError(`${path} is a filesystem root. Provide a narrower dirname.`);
  }

  /** Refuses patterns that reach the dirname itself or anything outside of it, such as an empty one or `..`. */
  validatePattern(): void {
    const path = resolve(this.#dirname);
    if (!PARENT.test(this.#pattern) && this.files.every((file) => resolve(file).startsWith(path + sep))) return;

    throw new InvalidPatternError(
      `\`${this.#pattern}\` matches more than what is below ${path}. Provide a narrower pattern.`,
    );
  }

  /** Matched lazily so validation can refuse a dirname before any globbing happens. */
  get files(): string[] {
    return (this.#files ??= glob({ dirname: this.#dirname, pattern: this.#pattern }));
  }

  run(): void {
    this.#output(`Target dirname is ${resolve(this.#dirname)}`);
    if (this.files.length === 0) {
      this.#announce(`No ${this.#pattern} Remains`);
      return;
    }
    this.#announce(`Total File Count to Clean: ${this.files.length}`);
    this.#announce(`Start Cleaning ${this.#pattern}`);
    this.#cleanFiles();
    this.#announce(`Cleaned ${this.#pattern}`);
    this.#announce(`Total Cleaned File Count: ${this.files.length}`);
  }

  #cleanFiles(): void {
    for (const file of this.files) this.#announce(`Cleaning ${file}`);
    if (this.#mode !== 'e') return;

    // With its trailing slash, a link would lead to the directory it points at.
    for (const file of this.files) rmSync(file.replace(/\/$/, ''), { recursive: true, force: true });
  }

  #announce(message: string): void {
    this.#output(`========== [${this.#mode === 'e' ? 'EXECUTION' : 'DRY RUN'}] ${message} ==========`);
  }

  #output(message: string): void {
    this.#io.write(`${message}\n`);
  }
}
