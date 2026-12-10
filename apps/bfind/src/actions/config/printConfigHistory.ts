import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { TSchema } from '@sinclair/typebox'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import { historyOf } from './historyOf'

const SHOWN = 15

/** Prints where the copies of earlier configs are, and the newest of them. `restore` is the command that restores one. */
export function printConfigHistory(configFile: ConfigFile<TSchema>, restore: string): void {
  try {
    // A change made by hand is kept as a copy when the config is loaded
    configFile.load()
  } catch {
    // Not valid: it is not kept, and a copy is what to restore
  }
  const history = historyOf(configFile)
  const filepaths = history.filepaths()
  const read = (filepath: string) => (fs.existsSync(filepath) ? fs.readFileSync(filepath, 'utf8') : undefined)
  const current = read(configFile.filepath)
  console.log(
    [
      'Each config that differs from the one before is kept here as a plain copy, named by when it was taken.',
      `Open them to choose one, then: ${restore}`,
      '',
      colors.cyan(history.dirpath),
      ...filepaths.slice(0, SHOWN).map((filepath, i) => {
        const isCurrent = !i && read(filepath) === current
        return `  ${filepath.slice(history.dirpath.length + 1)}${isCurrent ? colors.dim('  the current config') : ''}`
      }),
      ...(filepaths.length > SHOWN ? [colors.dim(`  and ${filepaths.length - SHOWN} older`)] : []),
    ].join('\n')
  )
}
