import type { DependencyGraph } from '../graph/DependencyGraph'
import type { ExportFile } from './ExportFile'
import type { Workspace } from '../workspaces/Workspace'

/** What the search for unused exports reads. */
export interface FindUnusedExportsInput {
  /** What every file imports, tests, examples and config files included, type-only imports too. */
  graph: DependencyGraph
  /** The workspaces to report on. */
  workspaces: readonly {
    workspace: Workspace
    /** The export files of a lib; none for any other. */
    exports: readonly ExportFile[]
    /** The files that are used without being imported: an entry that something starts, as a path from the repo root. */
    entries: readonly string[]
  }[]
  /**
   * The names that a file takes of a module it imports by the specifier, for an import of a lib's index: undefined
   * when it takes all of them (`import *`, `export *`, a dynamic import) or they are not known.
   */
  importedNames: (file: string, specifier: string) => readonly string[] | undefined
  /** Whether a file of the graph has the tag. */
  isTagged: (
    file: string,
    tag: 'testsFolder' | 'example' | 'benchmark' | 'temp' | 'config' | 'internal' | 'playground'
  ) => boolean
  /** Whether something other than an import names the file, so that it is used: a package.json or a script names its path. */
  isNamedByPath?: (file: string) => boolean
}
