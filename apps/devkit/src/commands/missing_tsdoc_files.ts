import type { Logger } from '@bemoje/node/createLogger'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'

export async function missingTsdocFilesAction(_opts: unknown, { logger: log }: { logger: Logger }) {
  const { exports, notDocumented, notInDedicatedFile } = checkLibsTsDoc()

  if (notDocumented.length) {
    log.error(`${notDocumented.length} named exports missing TSDoc in libs:`)
    notDocumented.forEach((filepath) => log.error(` ${filepath}`))
  } else {
    log.info('0 named exports missing TSDoc in libs.')
  }
  if (notInDedicatedFile.length) {
    log.error(`${notInDedicatedFile.length} named exports without dedicated files:`)
    notInDedicatedFile.forEach((line) => log.error(`  ${line}`))
  } else {
    log.info('0 named exports without dedicated files.')
  }
  log.info(
    `${exports.filter((exported) => exported.hasOwnFile && exported.summary).length} TSDoc summaries parsed in libs.`
  )

  if (notDocumented.length || notInDedicatedFile.length) {
    log.error('Exiting with code 1.')
    process.exitCode = 1
  }
}
