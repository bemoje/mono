import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { PresetParts } from './PresetParts'

/**
 * Prints each preset under the command that it is of: its name, and its line as it is saved. `command` is that of the
 * presets, as it is called.
 */
export function printPresets(parts: PresetParts, command: string, logger: ConsoleLike): void {
  const filled = Object.entries(parts).filter(([, lines]) => {
    return Object.keys(lines).length
  })
  if (!filled.length) {
    logger.log(`There is no preset. Save one with: ${command} set <name> <words...>`)
    return
  }
  const nameWidth = Math.max(
    ...filled.flatMap(([, lines]) => {
      return Object.keys(lines).map((name) => {
        return name.length
      })
    })
  )
  for (const [key, lines] of filled) {
    logger.log(key)
    for (const [name, line] of Object.entries(lines)) {
      logger.log(`  ${name.padEnd(nameWidth)}  ${line}`)
    }
  }
}
