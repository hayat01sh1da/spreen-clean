import assert from 'node:assert/strict';
import { symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { beforeEach, test } from 'node:test';
import { Application, InvalidModeError, InvalidPatternError, RootDirnameError } from '../src/index.ts';
import { StringOutput, Workspace } from './helper.ts';

const workspace = new Workspace(100);
const pattern = '*.txt';
let io = new StringOutput();

beforeEach(() => { io = new StringOutput(); });

test('an invalid mode is refused', () => {
  assert.throws(() => { Application.run({ dirname: workspace.dirname, pattern, mode: 'a', io }); }, (error) => {
    assert.ok(error instanceof InvalidModeError);
    assert.equal(error.message, 'a is invalid mode. Provide either `d`(default) or `e`.');
    return true;
  });
});

test('the default mode deletes nothing', () => {
  Application.run({ dirname: workspace.dirname, pattern, io });

  assert.equal(workspace.count(pattern), 100);
});

test('the mode `d` deletes nothing', () => {
  Application.run({ dirname: workspace.dirname, pattern, mode: 'd', io });

  assert.equal(workspace.count(pattern), 100);
});

test('the mode `e` deletes the files', () => {
  workspace.write('keep.log');
  Application.run({ dirname: workspace.dirname, pattern, mode: 'e', io });

  assert.deepEqual([workspace.count(pattern), workspace.count('*')], [0, 1]);
});

test('the dry run announces its progress', () => {
  const { dirname } = workspace;
  Application.run({ dirname, pattern, io });

  assert.ok(io.text.includes(`Target dirname is ${resolve(dirname)}\n`));
  assert.ok(io.text.includes('========== [DRY RUN] Total File Count to Clean: 100 ==========\n'));
  assert.ok(io.text.includes(`========== [DRY RUN] Cleaning ${join(dirname, 'test_file_001.txt')} ==========\n`));
});

test('the execution announces its progress', () => {
  Application.run({ dirname: workspace.dirname, pattern, mode: 'e', io });

  assert.ok(io.text.includes('========== [EXECUTION] Start Cleaning *.txt ==========\n'));
  assert.ok(io.text.includes('========== [EXECUTION] Cleaned *.txt ==========\n'));
  assert.ok(io.text.includes('========== [EXECUTION] Total Cleaned File Count: 100 ==========\n'));
});

test('nothing to clean is announced', () => {
  Application.run({ dirname: workspace.dirname, pattern: '*.log', io });

  assert.ok(io.text.includes('========== [DRY RUN] No *.log Remains ==========\n'));
});

test('a filesystem root is refused', () => {
  assert.throws(() => { Application.run({ dirname: '/', pattern, io }); }, (error) => {
    assert.ok(error instanceof RootDirnameError);
    assert.equal(error.message, '/ is a filesystem root. Provide a narrower dirname.');
    return true;
  });
  assert.equal(io.text, '');
});

for (const reaching of ['', '/', '..', '../*.txt', '{..,a}/*.txt']) {
  test(`the pattern \`${reaching}\` is refused`, () => {
    const { dirname } = workspace;

    assert.throws(() => { Application.run({ dirname, pattern: reaching, mode: 'e', io }); }, (error) => {
      assert.ok(error instanceof InvalidPatternError);
      assert.equal(
        error.message,
        `\`${reaching}\` matches more than what is below ${resolve(dirname)}. Provide a narrower pattern.`,
      );
      return true;
    });
    assert.deepEqual([io.text, workspace.count(pattern)], ['', 100]);
  });
}

test('two dots inside a name are no parent', () => {
  workspace.write('a..b.txt');
  Application.run({ dirname: workspace.dirname, pattern: 'a..b.txt', mode: 'e', io });

  assert.equal(workspace.count(pattern), 100);
});

test('a link is deleted without the directory it points at', () => {
  const { dirname } = workspace;
  workspace.write('sub/a.log');
  symlinkSync('.', join(dirname, 'link'));
  Application.run({ dirname: join(dirname, 'sub', '..'), pattern: 'link/', mode: 'e', io });

  assert.deepEqual([workspace.count('link'), workspace.count('*.log'), workspace.count(pattern)], [0, 1, 100]);
});
