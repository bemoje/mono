import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import { RepoProvidedTag } from '@bemoje/monorepo/RepoProvidedTag'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { TagIndex } from '@bemoje/tags/TagIndex'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import type { TestGlobs } from './repoGlobs'
import type { ToolGlobs } from './repoGlobs'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { formatTagDefinition } from '@bemoje/tags/formatTagDefinition'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '@bemoje/monorepo/listRepoFiles'
import { loadRepoGlobs } from './repoGlobs'
import repo from '../../../../repo.config.ts'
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

/** The globs of the files of a tool as devkit has them (`RepoGlobs`), the query of them, and the files they name. */
export interface ReportedFiles {
  /** The query of its files in repo.config.ts. */
  query: readonly TagQuery[]
  globs: ToolGlobs
  /** The files it works on. */
  files: string[]
}

/** The tests, with the files that decide the result of every test, the globs of them and the files they name. */
export interface ReportedTests extends ReportedFiles {
  globs: TestGlobs
  /** The files that decide the result of every test. */
  config: string[]
}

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

/** The files of the repo tagged (`listRepoFiles`), made once in a process for each repo root: what `dk report details` asks. */
const indexes = new Map<string, TagIndex>()

/**
 * The files of the repo as git sees them, each tagged with the tags of the repo (`getRepoTags`, `indexTags`), once for
 * its root: what `dk report details`, `tags` and `files` ask.
 */
export async function loadRepoIndex(): Promise<TagIndex> {
  const root = getRepoRootDirpath()
  const done = indexes.get(root)
  if (done) {
    return done
  }
  const index = indexTags((await loadRepoGlobs()).tags.tags, listRepoFiles())
  indexes.set(root, index)
  return index
}

/**
 * Makes the report of a repo: its tags and their files (`loadRepoIndex`), the globs of `loadRepoGlobs`, and the files
 * they name, found as a run of devkit finds them (`expandGlobs`).
 */
export async function createRepoReport(): Promise<RepoReport> {
  const root = getRepoRootDirpath()
  const globs = await loadRepoGlobs()
  const index = await loadRepoIndex()
  const filesOf = async (of: ToolGlobs, query: readonly TagQuery[]): Promise<ReportedFiles> => {
    return { query, globs: of, files: await expandGlobs(of.files, { root }) }
  }
  const testsOf = async (of: TestGlobs, query: readonly TagQuery[]): Promise<ReportedTests> => {
    return { ...(await filesOf(of, query)), globs: of, config: await expandGlobs(of.config, { root }) }
  }
  const tags = await getReportedTags()
  return {
    root,
    tags,
    // Whether git holds a file is a question of its list: the files it holds, tagged
    untagged: untaggedFiles(indexTags(index.tags, listRepoFiles({ isHeld: true })), Object.keys(RepoProvidedTag)),
    placeholders: globs.tags.placeholders,
    workspaces: workspacesOf(),
    testReads: globs.testReads,
    tools: {
      eslint: await filesOf(globs.eslint, repo.tools.eslint.files),
      prettier: await filesOf(globs.prettier, repo.tools.prettier.files),
      tests: await testsOf(globs.tests, repo.tools.vitest.tests),
    },
    problems: globs.problems,
  }
}

/**
 * Every tag of a repo, those of its repo.config.ts first, then those devkit provides, each with what it means, its
 * definition as written (or where devkit reads it from) and the files of the repo that have it (`loadRepoIndex`).
 */
export async function getReportedTags(): Promise<ReportedTag[]> {
  const { tags } = await loadRepoGlobs()
  const index = await loadRepoIndex()
  const readFromOf = (name: string) => {
    const from = tags.readFrom[name] ?? []
    return from.length > 3 ? [from[0], 'the package.json of each workspace'] : [...from]
  }
  return index.tags.names.map((name): ReportedTag => {
    const isProvided = Object.hasOwn(RepoProvidedTag, name)
    // One of devkit by the globs it made, one of repo.config.ts as written, with its placeholders
    const definition: TagDefinition = isProvided
      ? tags.tags.definitions[name]
      : repo.tags[name as keyof typeof repo.tags]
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
export function workspacesOf(): ReportedWorkspace[] {
  return getWorkspaces().map((workspace) => {
    return {
      path: workspace.path,
      name: workspace.name,
      kind: workspace.kind ?? null,
    }
  })
}
