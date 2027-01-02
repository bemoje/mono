import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { SavedHistory } from './SavedHistory'
import colors from 'ansi-colors'
import { assertConfigFailure } from '../file/assertConfigFailure'

const SHOWN = 15

/**
 * Prints the directory with the copies of earlier configs, and the names of the newest copies. `restore` is the command
 * line that the user is told to restore a copy with.
 */
export function printConfigHistory(
  configFile: ConfigFile<unknown>,
  { history, historyDirpath }: SavedHistory,
  restore: string,
  logger: ConsoleLike
): void {
  try {
    // loading the config saves a change that was made by hand as a copy, so
    // that the list has it too
    configFile.loadOrDefaults()
  } catch (error) {
    // a config with a mistake is not saved as a copy, and the user may be here
    // to find a copy to restore
    assertConfigFailure(error)
  }
  const entries = history.entries()
  const shown = entries.slice(0, SHOWN)
  const current = configFile.store.read()
  const currentAt = shown.findIndex((entry) => {
    return entry.read() === current
  })
  logger.log(
    [
      'Each config that differs from the one before is kept here as a plain copy, named by when it was taken.',
      `Open them to choose one, then: ${restore}`,
      '',
      colors.cyan(historyDirpath),
      ...shown.map(({ id }, i) => {
        return `  ${id}${i === currentAt ? colors.dim('  the current config') : ''}`
      }),
      ...(entries.length > SHOWN ? [colors.dim(`  and ${entries.length - SHOWN} older`)] : []),
    ].join('\n')
  )
}
