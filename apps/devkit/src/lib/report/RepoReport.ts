import type { ConfigProblem } from '../../repo/config/ConfigProblem'
import type { ReportedFiles } from './ReportedFiles'
import type { ReportedTag } from './ReportedTag'
import type { ReportedTests } from './ReportedTests'
import type { ReportedWorkspace } from './ReportedWorkspace'

/**
 * What a repo says of itself in its repo.config.ts, and what follows from it, each made where devkit makes it: what
 * `dk report details` prints.
 */
export interface RepoReport {
  root: string
  /** Every tag, those of repo.config.ts first, with the files of the repo that have it (`listRepoFiles`). */
  tags: ReportedTag[]
  /** The files of the repo that git holds and that no tag of repo.config.ts takes (those of devkit explain nothing). */
  untagged: string[]
  /** The placeholders of a glob, each with the folders it stands for (`getRepoTags`). */
  placeholders: Readonly<Record<string, readonly string[]>>
  workspaces: ReportedWorkspace[]
  /** The tests that say what they read without importing it, with the globs of that (`RepoGlobs`). */
  testReads: Record<string, string[]>
  /** The files of each tool, as a run of devkit finds them. */
  tools: { eslint: ReportedFiles; prettier: ReportedFiles; tests: ReportedTests }
  /** What devkit could not take of the config it read, and left out (`RepoGlobs`). */
  problems: ConfigProblem[]
}
