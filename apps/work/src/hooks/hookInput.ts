import { isObject } from '@bemoje/is/isObject'

/** The field `name` of a hook's input when it is a text; none when it is another thing, or the input is no object. */
export function stringField(input: unknown, name: string): string | undefined {
  if (!isObject(input)) {
    return undefined
  }
  const value = input[name]
  return typeof value === 'string' ? value : undefined
}
