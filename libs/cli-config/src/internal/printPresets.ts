import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { Presets } from '../Presets'

/** Prints the default preset, if any, then each preset: its name, and its line as it is saved. */
export function printPresets({ configFile, settings }: Presets, logger: ConsoleLike): void {
  const { defaultPreset, presets } = configFile.load()
  if (defaultPreset) {
    logger.log(`In every run (defaultPreset): ${defaultPreset}`)
  }
  const entries = Object.entries(presets)
  if (!entries.length) {
    logger.log(`There is no preset. Save one with: ${settings.command} set <name> <words...>`)
    return
  }
  const nameWidth = Math.max(
    ...entries.map(([name]) => {
      return name.length
    })
  )
  for (const [name, line] of entries) {
    logger.log(`${name.padEnd(nameWidth)}  ${line}`)
  }
}
