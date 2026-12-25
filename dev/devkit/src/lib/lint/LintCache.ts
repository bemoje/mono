import type { LintImports } from './LintImports'

/** What `lintRepo` keeps from one run to the next. */
export interface LintCache {
  /** The imports of the last run (`getLintImports`). */
  imports?: LintImports
  /** The stamp of each file that came out clean (`getLintStamps`), by its path. */
  stamps: Record<string, string>
}
