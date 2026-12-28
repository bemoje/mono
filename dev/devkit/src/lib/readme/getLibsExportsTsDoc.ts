import type { LibExportTsDoc } from './LibExportTsDoc'
import fs from 'fs-extra'
import { getLibsExports } from '../../repo/exports/getLibsExports'
import { getNamedExportTsDocSummary } from './getNamedExportTsDocSummary'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'

/**
 * Every export of the libs (`getLibsExports`), with the TSDoc summary of the file named after it, or else of the file
 * that declares it.
 */
export function getLibsExportsTsDoc(): LibExportTsDoc[] {
  const root = getRepoRootDirpath()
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

  return [...getLibsExports()].flatMap(([lib, libExports]) => {
    return libExports.map(({ name, filepath: absoluteDeclaredIn, workspace, isTypeOnly }) => {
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
      const summary = getNamedExportTsDocSummary(name, read(filepath)) || undefined
      return { lib, name, filepath, isTypeOnly, summary }
    })
  })
}
