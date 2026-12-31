/**
 * Spreens your workspace clean — the falcon's stoop, then the preen: deletes
 * files in a directory tree matching a glob pattern, defaulting to a dry run
 * that prints what would be removed before anything is touched.
 */
export { Application, InvalidModeError, InvalidPatternError, RootDirnameError } from './application.ts';
export type { ApplicationOptions } from './application.ts';
export { CLI } from './cli.ts';
export type { Output, Streams } from './streams.ts';
export { VERSION } from './version.ts';
