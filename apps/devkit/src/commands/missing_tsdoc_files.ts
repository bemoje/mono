import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/createLogger'
import { checkFailureToExitCode } from '../lib/checkFailureToExitCode'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'

/**
 * The command `missing-tsdoc-files`: `checkTsdoc`, and when it fails the line "Exiting with code 1." and exit code 1.
 */
export async function missingTsdocFilesAction(_opts: unknown, { logger }: { logger: Logger }) {
  await checkFailureToExitCode(
    () => checkTsdoc(logger),
    () => logger.error('Exiting with code 1.')
  )
}

/**
 * Checks the TSDoc of the libs (`checkLibsTsDoc`) and prints what it found: the exports missing TSDoc, the exports
 * without a file of their own, and how many summaries it parsed. It sets no exit code.
 *
 * @param log - Where it prints: its `info` and `error`.
 * @throws {CheckFailedError} When a named export is missing TSDoc or has no file of its own, after it has printed each.
 */
export async function checkTsdoc(log: Logger): Promise<void> {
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
    throw new CheckFailedError(
      [
        ...(notDocumented.length ? [`${notDocumented.length} named exports missing TSDoc in libs.`] : []),
        ...(notInDedicatedFile.length
          ? [`${notInDedicatedFile.length} named exports without dedicated files.`]
          : []),
      ].join('\n')
    )
  }
}
