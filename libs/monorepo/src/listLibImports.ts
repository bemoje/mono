import repo from '../../../repo.config.ts'
import type { LibImport } from './internal/LibImport'
import fse from 'fs-extra'

/** The folder of a lib whose files export types, as the part of a path from the lib's folder. */
const TYPES_FOLDER = `${repo.workspace.src}/${repo.workspace.types}/`

/** An import statement for each export of every lib, by its package name, in the order of the libs. */
export function listLibImports(): LibImport[] {
  return fse
    .globSync(`${repo.kinds.lib}/*/${repo.workspace.packageJson}`)
    .sort()
    .map((p) => {
      return fse.readJsonSync(p)
    })
    .flatMap((pkg) => {
      return (Object.entries(pkg.exports) as [string, string][])
        .filter(([k]) => {
          return k !== '.'
        })
        .map(([k, v]) => {
          const name = k.slice(2)
          const isType = v.endsWith('.d.ts') || v.includes(TYPES_FOLDER)
          const statement = `import ${isType ? 'type ' : ''}{ ${name} } from '${pkg.name}/${name}'`
          return { name, packageName: pkg.name, statement }
        })
    })
}
