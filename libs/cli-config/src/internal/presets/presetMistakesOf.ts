import type { PresetStore } from './PresetStore'
import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { defaultMistakesOfViews } from './defaultMistakesOfViews'
import { lineMistakesOf } from './lineMistakesOf'
import { presetViewOf } from './presetViewOf'
import { writtenSectionsOf } from './writtenSectionsOf'

/**
 * Each preset that cannot be read with what it names or holds a value that a command refuses, and each default of
 * `--presets` that names none, with what each stops.
 */
export function presetMistakesOf(presetStore: PresetStore, written: unknown): ListedMistake[] {
  const sections = writtenSectionsOf(written)
  const views: PresetView[] = presetStore.acceptingCommands().map((cmd) => {
    return presetViewOf(presetStore, sections, cmd)
  })
  return [...lineMistakesOf(presetStore, views), ...defaultMistakesOfViews(views)]
}
