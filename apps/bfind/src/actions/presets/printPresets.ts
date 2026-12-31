import { loadConfig } from '../../loadConfig'

/** Prints the default preset of the config, if any, then each preset: its name, and its line as it is typed. */
export function printPresets(): void {
  const config = loadConfig()
  if (config.defaultPreset) {
    console.log(`In every search (defaultPreset): ${config.defaultPreset}`)
  }
  const presets = Object.entries(config.presets)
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
