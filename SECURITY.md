## Supported Versions

- Only the latest scripts on `master` are supported.
- Historical tags or forks that diverge from the documented environment may not receive fixes.

## Ecosystem & Compatibility

| Component            | Version(s) / Tooling               | Notes                                                                                   |
| -------------------- | ---------------------------------- | --------------------------------------------------------------------------------------- |
| OS baseline          | WSL (Ubuntu 25.10)                 | Shared environment across tracks.                                                       |
| Ruby CLI utilities   | Ruby 4.1.0 (`.ruby-version`)       | Depend solely on the Ruby standard library; any extra gems must be declared per script. |
| Gemfile              | 4.0.16                             | Per-project dependency manifest; versions install via Bundler.                          |
| Bundler              | 4.0.16                             | Resolves and installs the gems declared in the Gemfile.                                 |
| Python CLI utilities | CPython 3.15.3 (`.python-version`)  | Standard-library only. Add new packages via a requirements file if needed.              |
| npm package          | Node.js v26.15.1 (`.node-version`) | Runs on Node.js 22.18 or later; no runtime dependencies.                                |

## Backward Compatibility

- Command-line flags and configuration prompts remain stable across Ruby 4.0.x and Python 3.14.x releases. If a migration is required, the README will include step-by-step guidance.
- Scripts are not tested on older interpreter majors, and we do not backport security fixes to them.

## Reporting a Vulnerability

Please report issues privately via **GitHub Security Advisory** (preferred) — open through the repository’s **Security → Report a vulnerability** workflow.

Acknowledgement occurs and status updates follow as soon as possible.  
After remediation we publish guidance alongside required dependency updates.
