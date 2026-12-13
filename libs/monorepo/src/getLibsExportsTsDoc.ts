import type { LibExportTsDoc } from './types/LibExportTsDoc'
import fs from 'fs-extra'
import { getLibsExports } from './getLibsExports'
import { getNamedExportTsDocSummary } from './getNamedExportTsDocSummary'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import upath from 'upath'

/**
 * Every export of the libs that is there when the code runs (`getLibsExports`), with the TSDoc summary of the file
 * named after it, or else of the file that declares it.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getLibsExportsTsDoc(root: string = getRepoRootDirpath()): LibExportTsDoc[] {
  const codeOf = new Map<string, string>()
  const read = (filepath: string) => {
    const cached = codeOf.get(filepath)
    if (cached !== undefined) {
      return cached
    }
    const code = fs.readFileSync(upath.join(root, filepath), 'utf8')
    codeOf.set(filepath, code)
    return code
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
