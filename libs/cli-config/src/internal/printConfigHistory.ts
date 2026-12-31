import { toError } from '@bemoje/fn/toError'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigHistory } from '@bemoje/config/ConfigHistory'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { TSchema } from '@sinclair/typebox'
import colors from 'ansi-colors'
import fs from 'fs-extra'

const SHOWN = 15

/** Prints where the copies of earlier configs are, and the newest of them. `restore` is the command that restores one. */
export function printConfigHistory(
  configFile: ConfigFile<TSchema>,
  history: ConfigHistory,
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
  const filepaths = history.filepaths()
  // Not there when it could not be written: its schema has a setting without a
  // default
  const current = fs.existsSync(configFile.filepath) ? fs.readFileSync(configFile.filepath, 'utf8') : undefined
  logger.log(
    [
      'Each config that differs from the one before is kept here as a plain copy, named by when it was taken.',
      `Open them to choose one, then: ${restore}`,
      '',
      colors.cyan(history.dirpath),
      ...filepaths.slice(0, SHOWN).map((filepath, i) => {
        const isCurrent = !i && fs.readFileSync(filepath, 'utf8') === current
        return `  ${filepath.slice(history.dirpath.length + 1)}${isCurrent ? colors.dim('  the current config') : ''}`
      }),
      ...(filepaths.length > SHOWN ? [colors.dim(`  and ${filepaths.length - SHOWN} older`)] : []),
    ].join('\n')
  )
}

// Not JSON, not as the schema says, or a failure of the file system
function isOfTheConfig(error: Error): boolean {
  return error.cause instanceof SyntaxError || error.name === 'SchemaValidationError' || 'syscall' in error
}
