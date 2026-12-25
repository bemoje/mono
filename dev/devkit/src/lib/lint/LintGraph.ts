import type { LintImports } from './LintImports'

/** What decides the lint result of each file of a repo, as `getLintStamps` takes it: paths from the root. */
export interface LintGraph extends LintImports {
  /** The files the linter lints. */
  files: readonly string[]
  /** The files that, with what they import, decide the result of every file: the lint config, the tsconfig files. */
  global: readonly string[]
  /** Every file of the repo: what a file depends on when its imports are not all known. */
  repoFiles: readonly string[]
}
