import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { RepoConfig } from '@bemoje/monorepo/RepoConfig'
import type { RepoProgram } from '@bemoje/monorepo/RepoProgram'
import type { RepoProgramName } from '@bemoje/monorepo/RepoProgramName'
import type { RepoPrograms } from '@bemoje/monorepo/RepoPrograms'
import { RepoProvidedTag } from '@bemoje/monorepo/RepoProvidedTag'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { TagIndex } from '@bemoje/tags/TagIndex'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import type { ToolGlobs } from './repoGlobs'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { formatTagDefinition } from '@bemoje/tags/formatTagDefinition'
import { getRepoPrograms } from '@bemoje/monorepo/getRepoPrograms'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '@bemoje/monorepo/listRepoFiles'
import { loadRepoGlobs } from './repoGlobs'
import { untaggedFiles } from '@bemoje/tags/untaggedFiles'

/** A workspace of the repo, by its path from the root, with its name and its kind (`Workspace.kind`). */
export interface ReportedWorkspace {
  path: string
  name: string
  /** Null for a workspace of no kind. */
  kind: WorkspaceKind | null
}

/** A tag of the repo, with the files of the repo that have it. */
export interface ReportedTag {
  name: string
  /** What it means, as its `what` says, or as devkit says of a tag it provides. */
  what: string | null
  /** Its definition as repo.config.ts writes it, or, for one devkit provides, the globs devkit made. */
  definition: string
  /** Whether devkit provides it (`RepoProvidedTag`), and repo.config.ts does not write it. */
  isProvided: boolean
  /** The files devkit makes a tag it provides from (.gitignore for `ignored`). */
  readFrom: string[]
  files: string[]
}

/** A program that devkit starts, and how it starts it (`runRepoProgram`). */
export interface ReportedProgram {
  name: RepoProgramName
  program: RepoProgram
  /** Whether the programs of repo.config.ts declare it; else it is started the built-in way (`BuiltInRepoPrograms`). */
  isDeclared: boolean
}

/** The globs of the files of a tool as the tasks have it (`RepoGlobs`), the query of them, and the files they name. */
export interface ReportedFiles {
  /** The query of its files in repo.config.ts. */
  query: readonly TagQuery[]
  globs: Pick<ToolGlobs, 'files'>
  /** The files it works on. */
  files: string[]
}

/** A tool with files that decide its result, with the globs of them and the files they name. */
export interface ReportedTool extends ReportedFiles {
  globs: ToolGlobs
  /** The files that decide its result. */
  config: string[]
}

/**
 * What a repo says of itself in its repo.config.ts, and what follows from it, each made where the tasks of `dk run`
 * make it: what `dk report repo` prints.
 */
export interface RepoReport {
  root: string
  /** repo.config.ts as it is. */
  config: RepoConfig
  /** Every tag, those of repo.config.ts first, with the files of the repo that have it (`listRepoFiles`). */
  tags: ReportedTag[]
  /** The files of the repo that git holds and that no tag of repo.config.ts takes (those of devkit explain nothing). */
  untagged: string[]
  /** The placeholders of a glob, each with the folders it stands for (`getRepoTags`). */
  placeholders: Readonly<Record<string, readonly string[]>>
  workspaces: ReportedWorkspace[]
  /** The tests that say what they read without importing it, with the globs of that (`RepoGlobs`). */
  testReads: Record<string, string[]>
  /** The files of each tool, as a run of the tasks finds them. */
  tools: { eslint: ReportedFiles; prettier: ReportedTool; tests: ReportedTool }
  /** Every program that devkit starts, in the order of `BuiltInRepoPrograms`, with how it starts it. */
  programs: ReportedProgram[]
  /** What devkit could not take of the config it read, and left out (`RepoGlobs`). */
  problems: ConfigProblem[]
}

/** The files of the repo tagged (`listRepoFiles`), made once in a process for a root: what `dk report repo` asks. */
const indexes = new Map<string, TagIndex>()

/**
 * The files of the repo as git sees them, each tagged with the tags of the repo (`getRepoTags`, `indexTags`), once for
 * a root: what `dk report repo`, `tags` and `files` ask.
 *
 * @throws {Error} When the root has no repo.config.ts, with what it is for.
 */
export async function loadRepoIndex(root: string): Promise<TagIndex> {
  const done = indexes.get(root)
  if (done) {
    return done
  }
  const index = indexTags((await loadRepoGlobs(root)).tags.tags, listRepoFiles(root))
  indexes.set(root, index)
  return index
}

/**
 * Makes the report of a repo: its tags and their files (`loadRepoIndex`), the globs of `loadRepoGlobs`, and the files
 * they name, found as a run of the tasks finds them (`expandGlobs`).
 *
 * @throws {Error} When the root has no repo.config.ts, with what it is for.
 */
export async function createRepoReport(root: string): Promise<RepoReport> {
  const globs = await loadRepoGlobs(root)
  const index = await loadRepoIndex(root)
  const { config } = globs
  const filesOf = async (of: Pick<ToolGlobs, 'files'>, query: readonly TagQuery[]): Promise<ReportedFiles> => {
    return { query, globs: of, files: await expandGlobs(of.files, { root }) }
  }
  const toolOf = async (of: ToolGlobs, query: readonly TagQuery[]): Promise<ReportedTool> => {
    return { ...(await filesOf(of, query)), globs: of, config: await expandGlobs(of.config, { root }) }
  }
  const tags = await getReportedTags(root)
  return {
    root,
    config,
    tags,
    // Whether git holds a file is a question of its list: the files it holds, tagged
    untagged: untaggedFiles(
      indexTags(index.tags, listRepoFiles(root, { isHeld: true })),
      Object.keys(RepoProvidedTag)
    ),
    placeholders: globs.tags.placeholders,
    workspaces: workspacesOf(root),
    testReads: globs.testReads,
    tools: {
      eslint: await filesOf(globs.eslint, config.tools.eslint.files),
      prettier: await toolOf(globs.prettier, config.tools.prettier.files),
      tests: await toolOf(globs.tests, config.tools.vitest.tests),
    },
    programs: getReportedPrograms(config.programs),
    problems: globs.problems,
  }
}

/**
 * Every program that devkit starts, in the order of `BuiltInRepoPrograms`, each with how it is started
 * (`getRepoPrograms`) and whether the programs of repo.config.ts declare it.
 *
 * @param programs - The programs of repo.config.ts, as devkit takes them (`parseRepoConfig`).
 */
export function getReportedPrograms(programs: RepoPrograms = {}): ReportedProgram[] {
  return Object.entries(getRepoPrograms(programs)).map(([name, program]) => {
    return {
      name: name as RepoProgramName,
      program,
      isDeclared: programs[name as RepoProgramName] !== undefined,
    }
  })
}

/**
 * Every tag of a repo, those of its repo.config.ts first, then those devkit provides, each with what it means, its
 * definition as written (or where devkit reads it from) and the files of the repo that have it (`loadRepoIndex`).
 *
 * @throws {Error} When the root has no repo.config.ts, with what it is for.
 */
export async function getReportedTags(root: string): Promise<ReportedTag[]> {
  const { config, tags } = await loadRepoGlobs(root)
  const index = await loadRepoIndex(root)
  const readFromOf = (name: string) => {
    const from = tags.readFrom[name] ?? []
    return from.length > 3 ? [from[0], 'the package.json of each workspace'] : [...from]
  }
  return index.tags.names.map((name): ReportedTag => {
    const isProvided = Object.hasOwn(RepoProvidedTag, name)
    // One of devkit by the globs it made, one of repo.config.ts as written, with its placeholders
    const definition = (isProvided ? tags.tags.definitions : config.tags)[name] as TagDefinition
    const isLong = typeof definition === 'object' && !Array.isArray(definition)
    return {
      name,
      what: isProvided
        ? RepoProvidedTag[name as RepoProvidedTag]
        : (isLong && (definition as { what?: string }).what) || null,
      definition: formatTagDefinition(definition),
      isProvided,
      readFrom: isProvided ? readFromOf(name) : [],
      files: [...(index.byTag.get(name) ?? [])],
    }
  })
}

/** The workspaces of a repo (`getWorkspaces`), each with its kind (`Workspace.kind`), in the order of their paths. */
export function workspacesOf(root: string): ReportedWorkspace[] {
  return getWorkspaces(root).map((workspace) => {
    return {
      path: workspace.path,
      name: workspace.name,
      kind: workspace.kind ?? null,
    }
  })
}
