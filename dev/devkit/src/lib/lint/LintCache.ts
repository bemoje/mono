import type { LintImports } from './LintImports'

/** What the lint of the repo keeps from one run to the next. */
export interface LintCache {
  /** The imports of the last run. */
  imports?: LintImports
  /** The stamp of each file that came out clean, by its path. */
  stamps: Record<string, string>
}
