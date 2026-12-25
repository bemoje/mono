import type { ExportFile } from './ExportFile'
import type { Workspace } from '../workspaces/Workspace'

/** What `findUnusedExports` says of one workspace. */
export interface UnusedExports {
  workspace: Workspace
  /** How many files of the workspace are exports: those of a lib's src/ and src/types/; any other has none. */
  exportCount: number
  /** The exports that no file imports, but the index and the lib's own tests, examples and benchmarks. */
  unused: ExportFile[]
  /**
   * The files that no file imports but the workspace's own tests, examples and benchmarks, or other files of this list:
   * dead code. Those of a lib are its internal files (`internal` of repo.config.ts), as nothing outside the lib can
   * reach one; those of an app are all its files. Paths from the repo root.
   */
  deadFiles: string[]
}
