import { configFile } from '../../config'
import { omit } from 'es-toolkit/object/omit'

/** Removes the preset of the name from the config, and says so. Throws when there is none. */
export function removePreset(name: string): void {
  if (!Object.hasOwn(configFile.load().presets, name)) {
    throw new Error(`There is no preset ${name}.`)
  }
  configFile.update((config) => {
    return { ...config, presets: omit(config.presets, [name]) }
  })
  console.log(`Removed the preset ${name}.`)
}
