import type { LintStamp } from './LintStamp'

/** The stamp of each file the linter lints (`getLintStamps`). */
export interface LintStamps {
  /** The files that decide the result of every file, with what they import. */
  global: readonly string[]
  /** The stamp of each file, by its path. */
  files: ReadonlyMap<string, LintStamp>
}
