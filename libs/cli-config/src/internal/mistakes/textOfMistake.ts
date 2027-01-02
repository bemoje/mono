import type { ConfigMistake } from '../../types/ConfigMistake'

/** Writes a mistake as its place and its message, such as `'defaults/app search/ext: Expected array, got 1'`. */
export function textOfMistake({ place, message }: ConfigMistake): string {
  return `${place.join('/') || 'the value'}: ${message}`
}
