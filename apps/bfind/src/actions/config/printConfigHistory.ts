import colors from 'ansi-colors'
import { configFile } from '../../config'
import fs from 'fs-extra'

const SHOWN = 15

export function printConfigHistory(): void {
  try {
    // A change made by hand is kept as a copy when the config is loaded
    configFile.load()
  } catch {
    // Not valid: it is not kept, and a copy is what to restore
  }
  const history = configFile.history!
  const filepaths = history.filepaths()
  const read = (filepath: string) => (fs.existsSync(filepath) ? fs.readFileSync(filepath, 'utf8') : undefined)
  const current = read(configFile.filepath)
  console.log(
    [
      'Each config that differs from the one before is kept here as a plain copy, named by when it was taken.',
      'Open them to choose one, then: bfind config restore <file>',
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
