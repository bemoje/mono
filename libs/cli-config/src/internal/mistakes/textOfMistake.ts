import type { ConfigMistake } from '../../types/ConfigMistake'

/** The place of a mistake and its problem, as `'defaults/app search/ext: Expected array, got 1'`. */
export function textOfMistake({ place, problem }: ConfigMistake): string {
  return `${place.join('/') || 'the value'}: ${problem}`
}
