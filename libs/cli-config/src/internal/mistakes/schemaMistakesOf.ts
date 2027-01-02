import type { ConfigMistake } from '../../types/ConfigMistake'
import { SchemaValidationError } from '@bemoje/tschema/SchemaValidationError'
import { uniqBy } from 'es-toolkit/array/uniqBy'

/**
 * Turns the error of a schema into mistakes, one for each place. When a place has more than one error, the first is
 * used.
 */
export function schemaMistakesOf({ errors, value }: SchemaValidationError): ConfigMistake[] {
  const firstOfEachPlace = uniqBy(errors, ({ path }) => {
    return path
  })
  return firstOfEachPlace.map((error) => {
    // an error has no message that fits here. The message for one error has it
    // on its second line
    const line = new SchemaValidationError([error], value, '').message.slice('\n'.length)
    const place = error.path.split('/').slice(1).map(unescapeKey)
    return { place, message: line.slice(`  ${error.path.slice(1) || 'the value'}: `.length) }
  })
}

// in a path, `~1` stands for a slash and `~0` for a tilde
function unescapeKey(key: string): string {
  return key.replaceAll('~1', '/').replaceAll('~0', '~')
}
