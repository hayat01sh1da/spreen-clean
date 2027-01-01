import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLI, VERSION } from '../src/index.ts';
import { StringOutput, Workspace } from './helper.ts';

const workspace = new Workspace(10);
const pattern = '*.txt';

function start(argv: string[], answer = ''): { status: number; out: string; err: string } {
  const [stdout, stderr] = [new StringOutput(), new StringOutput()];
  const status = CLI.start({ argv, stdout, stderr, ask: () => answer });
  return { status, out: stdout.text, err: stderr.text };
}

test('a dry run is the default', () => {
  const { status, out } = start([pattern, '--dirname', workspace.dirname]);

  assert.equal(status, 0);
  assert.ok(out.includes('========== [DRY RUN] Total File Count to Clean: 10 =========='));
  assert.equal(workspace.count(pattern), 10);
});

test('the execution mode deletes', () => {
  const { status, out } = start([pattern, '--dirname', workspace.dirname, '--mode', 'e']);

  assert.equal(status, 0);
  assert.ok(out.includes('========== [EXECUTION] Total Cleaned File Count: 10 =========='));
  assert.equal(workspace.count(pattern), 0);
});

test('the default pattern matches everything', () => {
  const { status, out } = start(['--dirname', workspace.dirname]);

  assert.equal(status, 0);
  assert.ok(out.includes('========== [DRY RUN] Total File Count to Clean: 10 =========='));
});

test('an invalid mode is refused', () => {
  const { status, err } = start([pattern, '--dirname', workspace.dirname, '--mode', 'a']);

  assert.equal(status, 1);
  assert.match(err, /invalid argument/);
  assert.equal(workspace.count(pattern), 10);
});

test('a filesystem root is refused', () => {
  const { status, err } = start([pattern, '--dirname', '/', '--mode', 'e']);

  assert.equal(status, 1);
  assert.match(err, /is a filesystem root/);
});

test('a bulk execution stops when declined', () => {
  workspace.fill(11, 101);
  const { status, out, err } = start([pattern, '--dirname', workspace.dirname, '--mode', 'e'], 'n');

  assert.equal(status, 1);
  assert.ok(out.includes('About to delete 101 files (more than 100). Type `y` to proceed: '));
  assert.equal(err, 'Aborted the execution mode without deleting anything.\n');
  assert.equal(workspace.count(pattern), 101);
});

test('a bulk execution proceeds when confirmed', () => {
  workspace.fill(11, 101);

  assert.equal(start([pattern, '--dirname', workspace.dirname, '--mode', 'e'], 'y').status, 0);
  assert.equal(workspace.count(pattern), 0);
});

test('`--yes` skips the confirmation', () => {
  workspace.fill(11, 101);
  const { status, out } = start([pattern, '--dirname', workspace.dirname, '--mode', 'e', '--yes']);

  assert.equal(status, 0);
  assert.ok(!out.includes('About to delete'));
  assert.equal(workspace.count(pattern), 0);
});

test('the version', () => {
  assert.deepEqual(start(['--version']), { status: 0, out: `${VERSION}\n`, err: '' });
});

test('the help', () => {
  const { status, out } = start(['--help']);

  assert.equal(status, 0);
  assert.match(out, /Usage: file-clean \[PATTERN\] \[options\]/);
});
