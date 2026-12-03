import type { Workspace } from '../workspace/Workspace'
import { WorkspaceEntryFile } from '../workspace/WorkspaceEntryFile'
import { getFileImports } from './getFileImports'
import { getWorkspaceFiles } from '../workspace/getWorkspaceFiles'
import { getWorkspaceSourceFiles } from '../workspace/getWorkspaceSourceFiles'
import { getWorkspaceSrcDirpath } from '../workspace/getWorkspaceSrcDirpath'
import upath from 'upath'

/**
 * An import where a file imports its own workspace by package name instead of by relative path.
 */
export interface WorkspaceSelfImport {
  /** Absolute path of the file that contains the import. */
  filepath: string
  /** The import statement as it is in the file. */
  statement: string
  /** The import statement with the relative module specifier in place of the package name. */
  fixedStatement: string
  /** The module specifier to replace: the workspace's package name. */
  replaceValue: string
  /** The relative module specifier to replace it with. */
  withValue: string
}

/**
 * Finds the imports in a workspace's files that import the workspace itself by its package name.
 * Such imports should be relative instead.
 *
 * The suggested replacement points at the source file named after the first imported name, if there is one.
 * Otherwise it points at the workspace's src/index file.
 */
export function getWorkspaceSelfImports(workspace: Workspace): WorkspaceSelfImport[] {
  const sourceFilesByName = new Map(
    getWorkspaceSourceFiles(workspace).map((filepath) => [upath.parse(filepath).name, filepath])
  )
  const indexFilepath = upath.join(getWorkspaceSrcDirpath(workspace), WorkspaceEntryFile.lib)

  return getWorkspaceFiles(workspace).flatMap((filepath) =>
    getFileImports(filepath)
      .filter(({ statement }) => statement.modulePath.path === workspace.name)
      .map(({ statement }) => {
        const firstName = statement.getNames({ unaliasNamedImports: true })[0]?.replace(/^type /, '')
        const target = (firstName && sourceFilesByName.get(firstName)) || indexFilepath
        const withValue = toRelativeSpecifier(filepath, target)
        // The package name in its quotes is the specifier. A function as the replacement, so that a `$` in the path
        // is not a pattern.
        const { quote } = statement.modulePath
        const fixedStatement = statement.code.replace(
          `${quote}${workspace.name}${quote}`,
          () => quote + withValue + quote
        )
        return { filepath, statement: statement.code, fixedStatement, replaceValue: workspace.name, withValue }
      })
  )
}

function toRelativeSpecifier(fromFilepath: string, toFilepath: string): string {
  const relative = upath.trimExt(upath.relative(upath.dirname(fromFilepath), toFilepath))
  return relative.startsWith('.') ? relative : `./${relative}`
}
