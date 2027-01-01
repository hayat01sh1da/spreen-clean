import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach } from 'node:test';
import { glob } from '../src/glob.ts';

/** Collects what is written to it. */
export class StringOutput {
  text = '';

  write(text: string): void {
    this.text += text;
  }
}

/** A temporary directory for each test, holding `test_file_001.txt` and so on. */
export class Workspace {
  dirname = '';

  constructor(count = 0) {
    beforeEach(() => {
      this.dirname = mkdtempSync(join(tmpdir(), 'spreen-clean-'));
      this.fill(1, count);
    });
    afterEach(() => { rmSync(this.dirname, { recursive: true, force: true }); });
  }

  fill(from: number, to: number): void {
    for (let index = from; index <= to; index += 1) this.write(`test_file_${String(index).padStart(3, '0')}.txt`);
  }

  write(...paths: string[]): void {
    for (const path of paths) {
      mkdirSync(dirname(join(this.dirname, path)), { recursive: true });
      writeFileSync(join(this.dirname, path), '');
    }
  }

  count(pattern: string): number {
    return glob({ dirname: this.dirname, pattern }).length;
  }
}
