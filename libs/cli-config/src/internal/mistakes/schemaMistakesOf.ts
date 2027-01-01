import type { ConfigMistake } from '../../types/ConfigMistake'
import { SchemaValidationError } from '@bemoje/tschema/SchemaValidationError'
import { uniqBy } from 'es-toolkit/array/uniqBy'

/** The mistakes that a schema found: the first of each place, said as the error of the schema says it. */
export function schemaMistakesOf({ errors, value }: SchemaValidationError): ConfigMistake[] {
  const firstOfEachPlace = uniqBy(errors, ({ path }) => {
    return path
  })
  return firstOfEachPlace.map((error) => {
    // with no message of its own, the error of one violation is its line
    const line = new SchemaValidationError([error], value, '').message.slice('\n'.length)
    const place = error.path.split('/').slice(1).map(unescapeKey)
    return { place, problem: line.slice(`  ${error.path.slice(1) || 'the value'}: `.length) }
  })
}

// a key of a path has ~1 for / and ~0 for ~
function unescapeKey(key: string): string {
  return key.replaceAll('~1', '/').replaceAll('~0', '~')
}
