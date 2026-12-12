import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'

/**
 * Checks the TSDoc of the libs (`checkLibsTsDoc`) and prints what it found: the exports missing TSDoc, the exports
 * without a file of their own, and how many summaries it parsed: the task `missing-tsdoc-files`.
 *
 * @param log - Where it prints: its `info` and `error`.
 * @throws {CheckFailedError} When a named export is missing TSDoc or has no file of its own, after it has printed each.
 */
export async function checkTsdoc(log: ConsoleLike): Promise<void> {
  const { exports, notDocumented, notInDedicatedFile } = checkLibsTsDoc()

  if (notDocumented.length) {
    log.error(`${notDocumented.length} named exports missing TSDoc in libs:`)
    notDocumented.forEach((filepath) => {
      return log.error(` ${filepath}`)
    })
  } else {
    log.info('0 named exports missing TSDoc in libs.')
  }
  if (notInDedicatedFile.length) {
    log.error(`${notInDedicatedFile.length} named exports without dedicated files:`)
    notInDedicatedFile.forEach((line) => {
      return log.error(`  ${line}`)
    })
  } else {
    log.info('0 named exports without dedicated files.')
  }
  log.info(
    `${
      exports.filter((exported) => {
        return exported.hasOwnFile && exported.summary
      }).length
    } TSDoc summaries parsed in libs.`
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
