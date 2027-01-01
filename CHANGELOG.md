# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).  
One repository hosts three packages, so releases are tagged per ecosystem (`ruby-vX.Y.Z` for the RubyGems gem, `python-vX.Y.Z` for the PyPI library, `npm-vX.Y.Z` for the npm package).

## [2.0.0] (PyPI and npm) - 2027-01-02

The second major release of the PyPI library and the npm package. The RubyGems gem stays at 1.0.0, because its methods took their arguments by name already. Existing commands keep working. Library methods with several arguments now take them by name, which breaks some existing calls.

### 1. Changed

- **Breaking (library):** methods with more than one argument take all of them by name, so that a call says what each value is. The commands and their options are unchanged.
  - PyPI: `Application.run(dirname='./tmp', pattern='*.log')` and `Application` no longer accept positional arguments.
  - npm: `CLI.start({ argv, stdout })` instead of a positional `argv`.
  - RubyGems: nothing changes, because its methods took their arguments by name already.

## [1.0.0] (RubyGem and PyPI) - 2026-12-31

The first stable release of the RubyGems gem and the PyPI library, next to the npm package 1.0.0. Their code is the same as in 0.1.5 (RubyGem) and 0.1.4 (PyPI).

### 1. Changed

- The commands, their options and the public API are stable: a breaking change comes with a new major version only.
- PyPI lists the library as `Production/Stable` instead of `Beta`.

## [0.1.5] (RubyGem) - 2026-12-31

### 1. Security

- A pattern with a trailing slash, such as `*/`, no longer deletes the files in the directory that a link points at, only the link itself. The PyPI library has this fix since 0.1.4.

## [1.0.0] (npm) - 2026-12-31

The first release of the npm package. The RubyGems gem and the PyPI library are unchanged.

### 1. Added

- The npm package `spreen-clean` with the same command, `file-clean`, options and output as the RubyGems gem and the PyPI library.
- A library with type definitions, published as ES modules for Node.js 22.18 or later. It has no runtime dependencies.
- Release automation: `.github/workflows/release--npm.yml` publishes on `npm-v*` tags through npm trusted publishing, with the OIDC grant isolated in an `npm`-environment publish job.

## [0.1.4] - 2026-12-31

`--mode e` could delete more than the files below the dirname. Please update.

### 1. Security

- Links to directories are no longer followed, so files outside of the dirname stay (Python). Only the link itself matches. The gem needs 0.1.5 for this.
- Patterns that reach the dirname itself or anything outside of it are refused: an empty one and `..` (Ruby and Python), `.`, `**` and absolute paths (Python).

### 2. Fixed

- `--mode e` no longer fails when a directory and the files in it both match (Python).

## [0.1.3] - 2026-12-31

A maintenance release for both packages — the `file-clean` CLI and the library behaviour are unchanged from 0.1.2.

### 1. Changed

- Renamed the GitHub Actions workflows to the job-first naming convention: files `<ecosystem>--<job>.yml` -> `<job>--<ecosystem>.yml` (e.g. `ci--pypi.yml`) and workflow names `<Ecosystem> - <Job>` -> `<Job> - <Ecosystem>` (e.g. `CI - PyPI`), with the README status badges updated to match.
- The release workflows are now `release--rubygem.yml` and `release--pypi.yml`; the RubyGems and PyPI Trusted Publishers are registered against the new filenames.
- The `Release - RubyGem` workflow declares the `rubygems` environment, so gem releases are listed under the GitHub deployments like the PyPI ones.
- The daily workflows run [`runtime-and-dependency-bump-action`](https://github.com/hayat01sh1da/runtime-and-dependency-bump-action) instead of the shell scripts under `.github/scripts/`, which are removed.

## [0.1.2] - 2026-08-06

A maintenance release for both packages — the `file-clean` CLI and the library behaviour are unchanged from 0.1.1.

### 1. Fixed

- `spreen_clean.__version__` reported `0.1.0` on the `0.1.1` release.  
  The constant in `PyPI/src/spreen_clean/__init__.py` is declared separately from the packaging metadata in `pyproject.toml`, and the `0.1.1` release bumped only the latter, so the published wheel carried a stale constant. Both now read `0.1.2`.  
  The gem is unaffected: its gemspec reads the `VERSION` constant, so the version has a single source there.
- `RubyGem/exe/file-clean` is now recorded with the executable bit set (`100644` -> `100755`), so the file shipped inside the gem is directly runnable.

### 2. Changed

- Development toolchain moved to CPython 3.14.7 (`PyPI/.python-version`) and the pinned development dependencies were refreshed (`RubyGem/Gemfile.lock`, `PyPI/requirements.lock`); Gemfile and Bundler moved 4.0.16 -> 4.0.18. Runtime dependencies are unchanged, and the published `requires-python` (`>= 3.10`) and `required_ruby_version` (`>= 3.4`) floors are untouched.
- The per-ecosystem READMEs shipped inside the packages restate the refreshed toolchain versions.

## [0.1.1] - 2026-07-20

### 1. Fixed

- `RubyGem - Release` workflow: `ruby/setup-ruby` now resolves the Ruby version from `RubyGem/.ruby-version` instead of erroring (`input ruby-version needs to be specified…`) when `.ruby-version` existed only at the repository root, so a `ruby-v*` tag push builds and publishes the gem to completion.

### 2. Changed

- Both packages now publish automatically via Trusted Publishing (OIDC) on their release tags (`ruby-vX.Y.Z` / `python-vX.Y.Z`); `PyPI/.python-version` mirrors the RubyGem toolchain scoping for symmetry across the ecosystem directories. The packaged `file-clean` CLI and library behaviour are unchanged from 0.1.0 — this is a release-automation maintenance release.

## [0.1.0] - 2026-07-20

### 1. Added

- `file-clean` CLI with an optional `PATTERN` argument defaulting to `*`, a `--dirname` option picking the directory tree to clean (default: `.`), a `--mode d|e` flag keeping the dry run as the default and requiring an explicit `e` to delete, plus `--version` and `--help`, replacing the interactive `rake run_file_cleaner` / `invoke run_file_cleaner` prompts as the packaged entry point (Ruby and Python).
- Injectable output stream: `Application` writes its progress log to an `io` argument (default: stdout) instead of sniffing the caller stack to detect a test environment.
- Ruby gem packaging: `SpreenClean` module under `RubyGem/lib/`, `require 'spreen-clean'` shim, `spreen-clean.gemspec`, `exe/file-clean`, and RBS signatures shipped in the gem.
- Python packaging: `spreen_clean` package under `PyPI/src/`, full PyPI metadata in `pyproject.toml`, `file-clean` console script, and the `py.typed` marker.
- The spreen-clean brand icon (`assets/spreen-clean-icon.svg`): the origami falcon sweeping scattered files off a malachite stone.
- Filesystem-root refusal: a dirname resolving to `/` (or a drive root like `C:\`) raises `RootDirnameError` before anything is scanned, so a stray `file-clean` can never sweep an entire drive (Ruby and Python).
- Bulk-delete confirmation: the execution mode asks for an explicit `y` when more than 100 files match, with a `--yes` flag to skip the prompt for scripted use (CLI, Ruby and Python).

### 2. Changed

- Named the packages **`spreen-clean`** per the `spreen-<function>` family naming, following the repository rename from `file-cleaners` (2026-07-17): RubyGem `spreen-clean` (`SpreenClean`), PyPI `spreen-clean` (`spreen_clean`), CLI `file-clean`.
- Renamed the ecosystem directories and workflow prefixes — `ruby/` → `RubyGem/` (`Ruby - *` → `RubyGem - *` workflows) and `python/` → `PyPI/` (`Python - *` → `PyPI - *`) — aligning the CI and daily-update workflows with the `rubygem--release.yml` / `pypi--release.yml` release-workflow convention.
- READMEs document the safety model (dry run by default, explicit `--mode e` to execute, root refusal, bulk-delete confirmation) and the packaged installation (`gem install spreen-clean` / `pipx install spreen-clean`) in-repo, and the Actions Status badges point at the renamed repository.
- The matched file list is computed lazily and exposed as a public `files` reader, so dirname validation runs before any globbing and the CLI can inspect the match count for the bulk-delete confirmation.

### 3. Removed

- Flat `RubyGem/src/` and `PyPI/src/application.py` script layouts and the interactive Rake/Invoke tasks (superseded by the packages and the CLI above); the `invoke` dependency is gone.
