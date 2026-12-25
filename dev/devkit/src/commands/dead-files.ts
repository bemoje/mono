import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getUnusedExports } from '../repo/exports/getUnusedExports'

/**
 * The command `dead-files`: fails while a file of a workspace is dead (`getUnusedExports`): an internal file of a lib,
 * or any file of an app or a dev workspace, that nothing uses but its own tests. Prints them by workspace. An unused export of a lib never fails it.
 *
 * @throws {CheckFailedError} Naming how many there are.
 */
export async function deadFilesAction({ logger }: RunContextOf<DevkitCommands['dead-files']>): Promise<void> {
  const withDead = (await getUnusedExports()).filter(({ deadFiles }) => {
    return deadFiles.length > 0
  })
  if (!withDead.length) {
    logger.log('No dead files.')
    return
  }
  let count = 0
  for (const { workspace, deadFiles } of withDead) {
    logger.error(`${workspace.name}:`)
    for (const file of deadFiles) {
      logger.error(`  ${file}`)
    }
    count += deadFiles.length
  }
  throw new CheckFailedError(
    `${count} dead file(s), which nothing uses but its own tests: use each outside tests, or delete it with its tests`
  )
}
