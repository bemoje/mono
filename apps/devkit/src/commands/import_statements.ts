import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import fse from 'fs-extra'

export async function importStatementsAction(_opts: object, { logger }: { logger: ConsoleLike }) {
  const lines = fse
    .globSync('libs/*/package.json')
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
          const isType = v.endsWith('.d.ts') || v.includes('src/types/')
          return `import ${isType ? 'type ' : ''}{ ${expName} } from '${pkg.name}/${expName}'`
        })
    })
  logger.log(`\n${lines.join('\n')}`)
}
