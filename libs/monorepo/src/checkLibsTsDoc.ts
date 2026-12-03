import type { LibsTsDocCheck } from './types/LibsTsDocCheck'
import fs from 'fs-extra'
import { getLibsExports } from './getLibsExports'
import { getNamedExportTsDocSummary } from './getNamedExportTsDocSummary'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceSourceFiles } from './getWorkspaceSourceFiles'
import upath from 'upath'

/**
 * Checks the TSDoc of the libs: every export that is there when the code runs (`getLibsExports`) has to be declared in
 * a file named after it, and has to have a TSDoc summary there.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function checkLibsTsDoc(root: string = getRepoRootDirpath()): LibsTsDocCheck {
  const codeOf = new Map<string, string>()
  const read = (filepath: string) => {
    if (!codeOf.has(filepath)) {
      codeOf.set(filepath, fs.readFileSync(filepath, 'utf8'))
    }
    return codeOf.get(filepath)!
  }

  const exports = [...getLibsExports(root)].flatMap(([lib, libExports]) =>
    libExports.map(({ name, filepath: declaredIn, workspace }) => {
      // Its own file: the one that declares it, or one of the lib that re-exports it (`export { x } from 'pkg'`)
      const ownFiles = getWorkspaceSourceFiles(workspace).filter((file) => upath.basename(file) === `${name}.ts`)
      const ownFile = ownFiles.find((file) => file === declaredIn) ?? ownFiles[0]
      const filepath = ownFile ?? declaredIn
      return {
        lib,
        libPath: workspace.relativePath,
        name,
        filepath: upath.relative(root, filepath),
        hasOwnFile: !!ownFile,
        summary: getNamedExportTsDocSummary(name, read(filepath)) || undefined,
        ignored: read(filepath).includes('// @ignore missing-tsdoc-files'),
      }
    })
  )

  return {
    exports: exports.map(({ ignored: _, libPath: __, ...exported }) => exported),
    notDocumented: exports
      .filter((exported) => exported.hasOwnFile && !exported.summary)
      .map((exported) => exported.filepath)
      .sort(),
    notInDedicatedFile: exports
      .filter((exported) => !exported.hasOwnFile && !exported.ignored)
      .map((exported) => `${exported.libPath} => ${exported.name}.ts`)
      .sort(),
  }
}
