import type { KeptPresets } from './KeptPresets'
import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { defaultMistakesOfViews } from './defaultMistakesOfViews'
import { lineMistakesOf } from './lineMistakesOf'
import { presetViewOf } from './presetViewOf'
import { writtenPartsOf } from './writtenPartsOf'

/**
 * Each preset that cannot be read with what it names or holds a value that a command refuses, and each default of
 * `--presets` that names none, with what each stops.
 */
export function presetMistakesOf(kept: KeptPresets, written: unknown): ListedMistake[] {
  const parts = writtenPartsOf(written)
  const views: PresetView[] = kept.takers().map((cmd) => {
    return presetViewOf(kept, parts, cmd)
  })
  return [...lineMistakesOf(kept, views), ...defaultMistakesOfViews(views)]
}
