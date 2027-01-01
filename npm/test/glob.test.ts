import assert from 'node:assert/strict';
import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { glob } from '../src/glob.ts';
import { Workspace } from './helper.ts';

const workspace = new Workspace();

function find(pattern: string): string[] {
  return glob({ dirname: workspace.dirname, pattern }).map((path) => path.slice(workspace.dirname.length + 1));
}

test('a pattern matches at any depth, directories included', () => {
  workspace.write('a.log', 'sub/b.log', 'sub/deep/c.txt', 'z.log');

  assert.deepEqual(find('*.log'), ['a.log', 'sub/b.log', 'z.log']);
  assert.deepEqual(find('*'), ['a.log', 'sub', 'sub/b.log', 'sub/deep', 'sub/deep/c.txt', 'z.log']);
  assert.deepEqual(find('deep/*'), ['sub/deep/c.txt']);
  assert.deepEqual(find('sub/**/*.txt'), ['sub/deep/c.txt']);
});

test('hidden files are only found on request', () => {
  workspace.write('.env', '.git/config', 'sub/.env');

  assert.deepEqual(find('*'), ['sub']);
  assert.deepEqual(find('.env'), ['.env', 'sub/.env']);
  assert.deepEqual(find('config'), []);
});

test('braces, sets and question marks', () => {
  workspace.write('a1.log', 'b2.txt', 'c33.txt', 'd[1].md', 'e+(x).md');

  assert.deepEqual(find('*.{log,txt}'), ['a1.log', 'b2.txt', 'c33.txt']);
  assert.deepEqual(find('{a,{b,c}3}?.*'), ['a1.log', 'c33.txt']);
  assert.deepEqual(find('[a-b]?.*'), ['a1.log', 'b2.txt']);
  assert.deepEqual(find('[^a]?.*'), ['b2.txt']);
  assert.deepEqual(find('d\\[1\\].md'), ['d[1].md']);
  assert.deepEqual(find('e+(x).md'), ['e+(x).md']);
});

test('links are found but not followed', () => {
  workspace.write('real/a.txt');
  symlinkSync(join(workspace.dirname, 'real'), join(workspace.dirname, 'link'));

  assert.deepEqual(find('*'), ['link', 'real', 'real/a.txt']);
});

test('a missing directory has no files', () => {
  assert.deepEqual(glob({ dirname: join(workspace.dirname, 'nowhere'), pattern: '*' }), []);
});

test('a trailing slash matches directories only', () => {
  workspace.write('a.txt', 'sub/deep/b.txt');

  assert.deepEqual(find('*/'), ['sub/', 'sub/deep/']);
  assert.deepEqual(find('a.txt/'), []);
});
