import { toError } from '@bemoje/fn/toError'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { KeptConfigs } from './KeptConfigs'
import colors from 'ansi-colors'
import { isOfTheConfig } from './isOfTheConfig'

const SHOWN = 15

/** Prints where the copies of earlier configs are, and the newest of them. `restore` is the command that restores one. */
export function printConfigHistory(
  configFile: ConfigFile<unknown>,
  { history, historyDirpath }: KeptConfigs,
  restore: string,
  logger: ConsoleLike
): void {
  try {
    // A change made by hand is kept as a copy when the config is loaded, which
    // also writes a config that is not there
    configFile.load()
  } catch (error) {
    // Not valid: it is not kept, and a copy is what to restore
    const failure = toError(error)
    if (!isOfTheConfig(failure)) {
      throw failure
    }
  }
  const entries = history.entries()
  const shown = entries.slice(0, SHOWN)
  // Not there when it could not be written: its schema has a setting without a
  // default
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
