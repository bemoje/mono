import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { PresetSections } from './PresetSections'

/**
 * Prints the name and the line of each preset, under the key of the command that it is saved for. `command` is the
 * command line of the command for presets, which is printed as a hint when there is no preset.
 */
export function printPresets(sections: PresetSections, command: string, logger: ConsoleLike): void {
  const filled = Object.entries(sections).filter(([, lines]) => {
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
