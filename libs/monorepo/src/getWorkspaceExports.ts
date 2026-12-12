import { RepoRootFile } from './RepoRootFile'
import type { Workspace } from './Workspace'
import { WorkspaceEntryFile } from './WorkspaceEntryFile'
import type { WorkspaceExport } from './types/WorkspaceExport'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import ts from 'typescript'
import upath from 'upath'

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
  const entryOf = (workspace: Workspace) => {
    return upath.join(workspace.srcDir, WorkspaceEntryFile.lib)
  }
  const withEntry = workspaces.filter((workspace) => {
    return fs.existsSync(workspace.absolute(entryOf(workspace)))
  })

  const tsConfigPath = upath.join(upath.resolve(root), RepoRootFile.tsconfig)
  const options = fs.existsSync(tsConfigPath)
    ? ts.getParsedCommandLineOfConfigFile(
        tsConfigPath,
        { noEmit: true, incremental: false },
        { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} }
      )?.options
    : undefined

  const program = ts.createProgram({
    rootNames: withEntry.map((workspace) => {
      return workspace.absolute(entryOf(workspace))
    }),
    options: options ?? {},
  })
  const checker = program.getTypeChecker()

  return withEntry.flatMap((workspace) => {
    const entry = checker.getSymbolAtLocation(program.getSourceFile(workspace.absolute(entryOf(workspace)))!)
    // A file that exports and imports nothing is not a module, and has no exports
    return (entry ? checker.getExportsOfModule(entry) : [])
      .map((exported) => {
        // What an `export ... from` names, in the file that declares it
        const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
        return { name: exported.name, target, declaration: target.declarations?.[0] }
      })
      .filter(({ declaration }) => {
        return declaration
      })
      .map(({ name, target, declaration }) => {
        return {
          workspace,
          name,
          kind:
            KINDS.find(([flag]) => {
              return target.flags & flag
            })?.[1] ?? 'type',
          isTypeOnly: !(target.flags & ts.SymbolFlags.Value),
          filepath: upath.normalize(declaration!.getSourceFile().fileName),
        }
      })
      .sort((a, b) => {
        return a.name < b.name ? -1 : 1
      })
  })
}
