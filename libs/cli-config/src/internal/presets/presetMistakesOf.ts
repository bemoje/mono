import type { PresetStore } from './PresetStore'
import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { defaultMistakesOfViews } from './defaultMistakesOfViews'
import { lineMistakesOf } from './lineMistakesOf'
import { presetViewOf } from './presetViewOf'
import { writtenSectionsOf } from './writtenSectionsOf'

/**
 * Lists the mistakes of the presets that only `config check` looks for: a preset that cannot be parsed, a preset with a
 * value that the app does not allow, and a default of `--presets` that names a preset which does not exist. `written`
 * is what the config file has for the presets.
 */
export function presetMistakesOf(presetStore: PresetStore, written: unknown): ListedMistake[] {
  const sections = writtenSectionsOf(written)
  const views: PresetView[] = presetStore.acceptingCommands().map((cmd) => {
    return presetViewOf(presetStore, sections, cmd)
  })
  return [...lineMistakesOf(presetStore, views), ...defaultMistakesOfViews(views)]
}
