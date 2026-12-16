import repo from '../../../../repo.config.ts'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import fse from 'fs-extra'

/** The folder of a lib whose files export types, as the part of a path from the lib's folder. */
const TYPES_FOLDER = `${repo.workspace.src}/${repo.workspace.types}/`

export async function importStatementsAction(_opts: object, { logger }: { logger: ConsoleLike }) {
  const lines = fse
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
          const expName = k.slice(2)
          const isType = v.endsWith('.d.ts') || v.includes(TYPES_FOLDER)
          return `import ${isType ? 'type ' : ''}{ ${expName} } from '${pkg.name}/${expName}'`
        })
    })
  logger.log(`\n${lines.join('\n')}`)
}
