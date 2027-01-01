import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'

/** Prints each preset: its name, and its line as it is saved. `command` is that of the presets, as it is called. */
export function printPresets(
  presets: Readonly<Record<string, string>>,
  command: string,
  logger: ConsoleLike
): void {
  const entries = Object.entries(presets)
  if (!entries.length) {
    logger.log(`There is no preset. Save one with: ${command} set <name> <words...>`)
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
