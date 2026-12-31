## 1. Environment

- Node.js v26.15.1
- pnpm 12.31.0

## 2. Installation

```command
$ npm install --global spreen-clean
```

Or run it without installing: `npx --package spreen-clean file-clean`.  
Requires Node.js 22.18 or later.

For development, install the dependencies with pnpm:

```command
$ pnpm install
```

## 3. Execution

```command
$ file-clean '*.log' --dirname ./tmp
Target dirname is /home/hayat01sh1da/workspace/tmp
========== [DRY RUN] Total File Count to Clean: 2 ==========
========== [DRY RUN] Start Cleaning *.log ==========
========== [DRY RUN] Cleaning ./tmp/app.log ==========
========== [DRY RUN] Cleaning ./tmp/jobs/worker.log ==========
========== [DRY RUN] Cleaned *.log ==========
========== [DRY RUN] Total Cleaned File Count: 2 ==========
```

The dry run above is the default. Once the list looks right, execute the deletion with `--mode e` (this cannot be undone):

```command
$ file-clean '*.log' --dirname ./tmp --mode e
Target dirname is /home/hayat01sh1da/workspace/tmp
========== [EXECUTION] Total File Count to Clean: 2 ==========
========== [EXECUTION] Start Cleaning *.log ==========
========== [EXECUTION] Cleaning ./tmp/app.log ==========
========== [EXECUTION] Cleaning ./tmp/jobs/worker.log ==========
========== [EXECUTION] Cleaned *.log ==========
========== [EXECUTION] Total Cleaned File Count: 2 ==========
```

With no arguments, `file-clean` dry-runs every file under the current directory (`PATTERN` defaults to `*`, `--dirname` to `.`).

Three guardrails back the dry-run default: a dirname resolving to a filesystem root (`/`, `C:\`, ...) is refused before anything is scanned, a pattern that reaches beyond what is below the dirname (an empty one, `..`, ...) is refused before anything is deleted, and when the execution mode matches more than 100 files the CLI asks for an explicit `y` first — pass `--yes` to skip the prompt in scripts:

```command
$ file-clean '*.log' --dirname ./tmp --mode e
About to delete 101 files (more than 100). Type `y` to proceed: n
Aborted the execution mode without deleting anything.
```

As a library (ES modules, with type definitions):

```ts
import { Application } from 'spreen-clean';

Application.run({ dirname: './tmp', pattern: '*.log' });            // dry run
Application.run({ dirname: './tmp', pattern: '*.log', mode: 'e' }); // execute

// The progress log goes to stdout by default; pass anything with a `write` method to capture it.
let log = '';
Application.run({ dirname: './tmp', pattern: '*.log', io: { write: (text) => { log += text; } } });
```

## 4. Unit Test

```command
$ pnpm test
```

## 5. Static Code Analysis

```command
$ pnpm lint
```

## 6. Type Checks

```command
$ pnpm typecheck
```

## 7. Build & Release

```command
$ pnpm pack
$ npm install --global ./spreen-clean-1.0.0.tgz
```

Releases are tagged `npm-vX.Y.Z`; update [CHANGELOG.md](https://github.com/hayat01sh1da/spreen-clean/blob/master/CHANGELOG.md) with every release.
