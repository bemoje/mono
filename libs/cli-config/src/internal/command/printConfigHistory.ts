import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { SavedHistory } from './SavedHistory'
import colors from 'ansi-colors'
import { assertConfigFailure } from '../file/assertConfigFailure'

const SHOWN = 15

/** Prints where the copies of earlier configs are, and the newest of them. `restore` is the command that restores one. */
export function printConfigHistory(
  configFile: ConfigFile<unknown>,
  { history, historyDirpath }: SavedHistory,
  restore: string,
  logger: ConsoleLike
): void {
  try {
    // A change made by hand is kept as a copy when the config is loaded
    configFile.loadOrDefaults()
  } catch (error) {
    // Not valid: it is not kept, and a copy is what to restore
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
