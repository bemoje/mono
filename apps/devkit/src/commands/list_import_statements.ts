import type { Logger } from '@bemoje/node/Logger'
import fse from 'fs-extra'

export async function listImportStatementsAction(_opts: object, { logger }: { logger: Logger }) {
  const lines = fse
    .globSync('libs/*/package.json')
    .sort()
    .map((p) => fse.readJsonSync(p))
    .flatMap((pkg) =>
      (Object.entries(pkg.exports) as [string, string][])
        .filter(([k]) => k !== '.')
        .map(([k, v]) => {
          const expName = k.slice(2)
          const isType = v.endsWith('.d.ts') || v.includes('src/types/')
          return `import ${isType ? 'type ' : ''}{ ${expName} } from '${pkg.name}/${expName}'`
        })
    )
  logger.log(`\n${lines.join('\n')}`)
}
