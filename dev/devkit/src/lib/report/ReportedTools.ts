import type { ReportedSelection } from './ReportedSelection'

/** The tools of the repo, each with what says its files. */
export interface ReportedTools {
  eslint: ReportedSelection
  prettier: ReportedSelection
  typescript: { projects: readonly string[] }
  vitest: ReportedSelection & {
    /** The tags of the files that configure the tests. */
    configuredBy: readonly string[]
    /** The files a change to which runs every test. */
    config: string[]
    /** The tests that name files they read without importing them, with the globs of those. */
    testReads: Record<string, string[]>
  }
  coverage: ReportedSelection
}
