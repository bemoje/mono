import { RepoRootFile } from '../repo/RepoRootFile'
import type { Workspace } from './Workspace'
import { WorkspaceEntryFile } from './WorkspaceEntryFile'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../repo/getRepoRootDirpath'
import { getWorkspaceSrcDirpath } from './getWorkspaceSrcDirpath'
import ts from 'typescript'
import upath from 'upath'

/**
 * Something that the entry file of a workspace exports.
 */
export interface WorkspaceExport {
  /** The workspace whose entry file exports it. */
  workspace: Workspace
  /** The name it is exported by. A default export is named 'default'. */
  name: string
  /** What it is. A name that is both a value and a type is named after the value. */
  kind: 'function' | 'class' | 'enum' | 'variable' | 'namespace' | 'interface' | 'type'
  /** Whether it is a type and nothing else, so that it is not there when the code runs. */
  isTypeOnly: boolean
  /** Absolute path of the file that declares it, with forward slashes. */
  filepath: string
}

// The kinds in the order they are looked for: a name can be several things at once, and the first one names it
const KINDS: [ts.SymbolFlags, WorkspaceExport['kind']][] = [
  [ts.SymbolFlags.Function, 'function'],
  [ts.SymbolFlags.Class, 'class'],
  [ts.SymbolFlags.Enum, 'enum'],
  [ts.SymbolFlags.Variable, 'variable'],
  [ts.SymbolFlags.ValueModule, 'namespace'],
  [ts.SymbolFlags.Interface, 'interface'],
]

/**
 * Lists what the entry file (src/index.ts) of each given workspace exports, as TypeScript sees it: every name,
 * through every `export * from` and `export { } from`, each with the file that declares it. No code is run.
 *
 * One TypeScript program is made for all the workspaces together, which takes a second or two for a whole repo. So
 * give all the workspaces in one call. A workspace without a src/index.ts has no exports.
 *
 * @param workspaces - The exports come in the order of the workspaces, and sorted by name within each.
 * @param root - The repo root, whose tsconfig.json is used if it has one. Defaults to the root of the repo that
 * contains the current working directory.
 */
export function getWorkspaceExports(
  workspaces: Workspace[],
  root: string = getRepoRootDirpath()
): WorkspaceExport[] {
  const entryOf = (workspace: Workspace) => upath.join(getWorkspaceSrcDirpath(workspace), WorkspaceEntryFile.lib)
  const withEntry = workspaces.filter((workspace) => fs.existsSync(entryOf(workspace)))

  const tsConfigPath = upath.join(upath.resolve(root), RepoRootFile.tsconfig)
  const options = fs.existsSync(tsConfigPath)
    ? ts.getParsedCommandLineOfConfigFile(
        tsConfigPath,
        { noEmit: true, incremental: false },
        { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} }
      )?.options
    : undefined

  const program = ts.createProgram({ rootNames: withEntry.map(entryOf), options: options ?? {} })
  const checker = program.getTypeChecker()

  return withEntry.flatMap((workspace) => {
    const entry = checker.getSymbolAtLocation(program.getSourceFile(entryOf(workspace))!)
    // A file that exports and imports nothing is not a module, and has no exports
    return (entry ? checker.getExportsOfModule(entry) : [])
      .map((exported) => {
        // What an `export ... from` names, in the file that declares it
        const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
        return { name: exported.name, target, declaration: target.declarations?.[0] }
      })
      .filter(({ declaration }) => declaration)
      .map(({ name, target, declaration }) => {
        return {
          workspace,
          name,
          kind: KINDS.find(([flag]) => target.flags & flag)?.[1] ?? 'type',
          isTypeOnly: !(target.flags & ts.SymbolFlags.Value),
          filepath: upath.normalize(declaration!.getSourceFile().fileName),
        }
      })
      .sort((a, b) => (a.name < b.name ? -1 : 1))
  })
}
