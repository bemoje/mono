import type { TagQuery } from '@bemoje/tags/TagQuery'
import type { ToolGlobs } from '../../repo/config/ToolGlobs'

/** The globs of the files of a tool as devkit has them (`RepoGlobs`), the query of them, and the files they name. */
export interface ReportedFiles {
  /** The query of its files in repo.config.ts. */
  query: readonly TagQuery[]
  globs: ToolGlobs
  /** The files it works on. */
  files: string[]
}
