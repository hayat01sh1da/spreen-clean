import { readSync } from 'node:fs';
import { Application, InvalidModeError, InvalidPatternError, RootDirnameError } from './application.ts';
import { OptionParser, ParseError } from './option-parser.ts';
import type { Streams } from './streams.ts';
import { VERSION } from './version.ts';

const MODES = ['d', 'e'] as const;
/** The execution mode asks for confirmation above this many matches. */
const BULK_DELETE_THRESHOLD = 100;

export interface CLIOptions extends Streams {
  /** Reads the answer to the confirmation. */
  ask: () => string;
}

/** Command line interface behind the `file-clean` executable. */
export class CLI {
  readonly #argv: readonly string[];
  readonly #streams: Streams;
  readonly #ask: () => string;
  readonly #parser: OptionParser;
  #dirname = '.';
  #mode = 'd';
  #skipConfirmation = false;
  #action: (pattern: string) => number = (pattern) => this.#cleanFiles(pattern);

  /** Returns the exit status. */
  static start(argv: readonly string[] = process.argv.slice(2), options: Partial<CLIOptions> = {}): number {
    return new CLI(argv, options).run();
  }

  constructor(argv: readonly string[], options: Partial<CLIOptions> = {}) {
    this.#argv = argv;
    this.#streams = { stdout: options.stdout ?? process.stdout, stderr: options.stderr ?? process.stderr };
    this.#ask = options.ask ?? readLine;
    this.#parser = this.#createParser();
  }

  run(): number {
    try {
      const [pattern = '*'] = this.#parser.parse(this.#argv);
      return this.#action(pattern);
    } catch (error) {
      if (
        error instanceof ParseError || error instanceof InvalidModeError || error instanceof RootDirnameError ||
        error instanceof InvalidPatternError
      ) {
        this.#streams.stderr.write(`${error.message}\n`);
        return 1;
      }
      throw error;
    }
  }

  #cleanFiles(pattern: string): number {
    const application = new Application({
      dirname: this.#dirname, pattern, mode: this.#mode, io: this.#streams.stdout,
    });
    application.validateMode();
    application.validateDirname();
    application.validatePattern();
    if (!this.#confirmed(application)) {
      this.#streams.stderr.write('Aborted the execution mode without deleting anything.\n');
      return 1;
    }
    application.run();
    return 0;
  }

  /**
   * Guards the execution mode against oversized sweeps: above
   * BULK_DELETE_THRESHOLD matches it asks for an explicit `y`, unless `--yes`
   * was given for scripted use.
   */
  #confirmed(application: Application): boolean {
    if (this.#mode !== 'e' || this.#skipConfirmation) return true;

    const count = application.files.length;
    if (count <= BULK_DELETE_THRESHOLD) return true;

    this.#streams.stdout.write(
      `About to delete ${count} files (more than ${BULK_DELETE_THRESHOLD}). Type \`y\` to proceed: `,
    );
    return ['y', 'yes'].includes(this.#ask().trim().toLowerCase());
  }

  #print(text: string): number {
    this.#streams.stdout.write(text);
    return 0;
  }

  #createParser(): OptionParser {
    const parser = new OptionParser('Usage: file-clean [PATTERN] [options]');
    return parser
      .on('--dirname DIR', 'Directory tree to clean (default: .)', (value) => { this.#dirname = value; })
      .on('--mode MODE', `Operation mode (${MODES.join(' or ')}; d = dry run, e = execute, default: d)`, (value) => {
        this.#mode = value;
      }, MODES)
      .on('--yes', 'Skip the bulk-delete confirmation in the execution mode', () => { this.#skipConfirmation = true; })
      .on('--version', 'Print the version', () => { this.#action = () => this.#print(`${VERSION}\n`); })
      .on('-h, --help', 'Print this help', () => { this.#action = () => this.#print(parser.toString()); });
  }
}

/** One line from the standard input, empty at its end. */
function readLine(): string {
  const byte = Buffer.alloc(1);
  let line = '';
  try {
    while (readSync(0, byte) === 1 && byte.toString() !== '\n') line += byte.toString();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EOF') throw error;
  }
  return line;
}
