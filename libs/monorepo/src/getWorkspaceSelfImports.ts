import type { Workspace } from './Workspace'
import { WorkspaceEntryFile } from './WorkspaceEntryFile'
import type { WorkspaceSelfImport } from './types/WorkspaceSelfImport'
import { getFileImports } from './getFileImports'
import upath from 'upath'

/**
 * Finds the imports in a workspace's files that import the workspace itself by its package name: `import`,
 * `export ... from`, `import()` and `require()`. Such imports should be relative instead.
 *
 * The suggested replacement points at the source file named after the first name in braces (the name in the module,
 * where it is aliased), or else the default import, if there is such a file. Otherwise, and for a namespace import or
 * one without names, it points at the workspace's src/index file.
 */
export function getWorkspaceSelfImports(workspace: Workspace): WorkspaceSelfImport[] {
  const sourceFilesByName = new Map(
    workspace.sourceFiles().map((filepath) => {
      return [upath.parse(filepath).name, filepath]
    })
  )
  const indexFilepath = upath.join(workspace.srcDir, WorkspaceEntryFile.lib)

  return workspace.files().flatMap((filepath) => {
    return getFileImports(workspace.absolute(filepath))
      .filter((imp) => {
        return imp.specifier === workspace.name
      })
      .map((imp) => {
        const firstName = imp.named[0] ? (imp.named[0].propertyName ?? imp.named[0].name) : imp.defaultName
        const target = (firstName && sourceFilesByName.get(firstName)) || indexFilepath
        return { ...imp, withValue: toRelativeSpecifier(filepath, target) }
      })
  })
}

function toRelativeSpecifier(fromFilepath: string, toFilepath: string): string {
  const relative = upath.trimExt(upath.relative(upath.dirname(fromFilepath), toFilepath))
  return relative.startsWith('.') ? relative : `./${relative}`
}
