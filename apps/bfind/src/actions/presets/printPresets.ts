import { loadConfig } from '../../loadConfig'

/** Prints each preset of the config: its name, and its line as it is typed. */
export function printPresets(): void {
  const presets = Object.entries(loadConfig().presets)
  if (!presets.length) {
    console.log('There is no preset. Save one with: bfind presets set <name> <words...>')
    return
  }
  const nameWidth = Math.max(
    ...presets.map(([name]) => {
      return name.length
    })
  )
  for (const [name, line] of presets) {
    console.log(`${name.padEnd(nameWidth)}  ${line}`)
  }
}
