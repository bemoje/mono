import type { LibExportTsDoc } from './types/LibExportTsDoc'
import fs from 'fs-extra'
import { getLibsExports } from './getLibsExports'
import { getNamedExportTsDocSummary } from './getNamedExportTsDocSummary'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import upath from 'upath'

/**
 * Every export of the libs that is there when the code runs (`getLibsExports`), with its TSDoc summary as the file
 * named after it has it, or else the file that declares it.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getLibsExportsTsDoc(root: string = getRepoRootDirpath()): LibExportTsDoc[] {
  const codeOf = new Map<string, string>()
  const read = (filepath: string) => {
    if (!codeOf.has(filepath)) {
      codeOf.set(filepath, fs.readFileSync(upath.join(root, filepath), 'utf8'))
    }
    return codeOf.get(filepath)!
  }

  return [...getLibsExports(root)].flatMap(([lib, libExports]) => {
    return libExports.map(({ name, filepath: absoluteDeclaredIn, workspace }) => {
      const declaredIn = upath.relative(root, absoluteDeclaredIn)
      // Its own file: the one that declares it, or one of the lib that re-exports it (`export { x } from 'pkg'`)
      const ownFiles = workspace.sourceFiles().filter((file) => {
        return upath.basename(file) === `${name}.ts`
      })
      const filepath =
        ownFiles.find((file) => {
          return file === declaredIn
        }) ??
        ownFiles[0] ??
        declaredIn
      return { lib, name, filepath, summary: getNamedExportTsDocSummary(name, read(filepath)) || undefined }
    })
  })
}
