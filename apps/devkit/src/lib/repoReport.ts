import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { RepoConfig } from '@bemoje/monorepo/defineRepoConfig'
import type { ToolGlobs } from './repoGlobs'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { getConfigFileNamesByKey } from '@bemoje/monorepo/getConfigFileNamesByKey'
import { getWorkspaceKind } from '@bemoje/monorepo/getWorkspaceKind'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { loadRepoGlobs } from './repoGlobs'

/** A workspace of the repo, by its path from the root, with its name and its kind (`getWorkspaceKind`). */
export interface ReportedWorkspace {
  path: string
  name: string
  /** Null for a workspace of no kind. */
  kind: WorkspaceKind | null
}

/** The globs of a tool as the tasks have them (`RepoGlobs`), and the files they name. */
export interface ReportedTool {
  globs: ToolGlobs
  /** The files it works on. */
  files: string[]
  /** The files that decide its result. */
  config: string[]
}

/**
 * What a repo says of itself in its repo.config.ts, and what follows from it, each made where the tasks of `dk run`
 * make it: what `dk repo` prints.
 */
export interface RepoReport {
  root: string
  /** repo.config.ts as it is. */
  config: RepoConfig
  /** The config files it declares by what they configure, of the root and of a workspace (`getConfigFileNamesByKey`). */
  configFileNames: Record<string, { root: string[]; workspace: string[] }>
  /** Every config file by what it configures, as paths from the root (`RepoGlobs`). */
  configFiles: Record<string, string[]>
  workspaces: ReportedWorkspace[]
  /** What each ignore file that a tool honours leaves out, by the file's name, as globs (`RepoGlobs`). */
  ignored: Record<string, string[]>
  /** The tests that say what they read without importing it, with the globs of that (`RepoGlobs`). */
  testReads: Record<string, string[]>
  /** The files of each tool, as a run of the tasks finds them. */
  tools: Record<'eslint' | 'prettier' | 'knip' | 'typescript' | 'tests', ReportedTool>
  /** What devkit could not take of the config it read, and left out (`RepoGlobs`). */
  problems: ConfigProblem[]
}

/**
 * Makes the report of a repo: the globs of `loadRepoGlobs`, and the files they name, found as a run of the tasks finds
 * them (`expandGlobs`).
 *
 * @throws {Error} When the root has no repo.config.ts, with what it is for.
 */
export async function createRepoReport(root: string): Promise<RepoReport> {
  const globs = await loadRepoGlobs(root)
  const toolOf = async (of: ToolGlobs): Promise<ReportedTool> => ({
    globs: of,
    files: await expandGlobs(of.files, { root }),
    config: await expandGlobs(of.config, { root }),
  })
  return {
    root,
    config: globs.config,
    configFileNames: getConfigFileNamesByKey(globs.config),
    configFiles: globs.configFiles,
    workspaces: workspacesOf(root),
    ignored: globs.ignored,
    testReads: globs.testReads,
    tools: {
      eslint: await toolOf(globs.eslint),
      prettier: await toolOf(globs.prettier),
      knip: await toolOf(globs.knip),
      typescript: await toolOf(globs.typescript),
      tests: await toolOf(globs.tests),
    },
    problems: globs.problems,
  }
}

/** The workspaces of a repo (`getWorkspaces`), each with its kind (`getWorkspaceKind`), in the order of their paths. */
export function workspacesOf(root: string): ReportedWorkspace[] {
  return getWorkspaces(root).map((workspace) => ({
    path: workspace.relativePath,
    name: workspace.name,
    kind: getWorkspaceKind(workspace) ?? null,
  }))
}
