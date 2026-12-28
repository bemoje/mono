import type { Kind } from './Kind'
import { KINDS } from './KINDS'
import { refusalOf } from './refusalOf'

/**
 * The kind of a collection that the function `name` was given. A kind that is not `taken` is refused, and so is what is
 * of none: another iterable, `null`, a string, and an object that is not plain, such as a Promise or an instance of a
 * class. The message says what to do: it names the form of the function (`helper`) for an iterable, `map.iterable`.
 */
export function kindOf(
  name: string,
  helper: object,
  collection: unknown,
  taken: readonly Kind[] = Object.values(KINDS)
): Kind {
  const kind = findKind(collection)
  if (kind && taken.includes(kind)) {
    return kind
  }
  const refusal = kind ? `, not ${kind.word}` : refusalOf(name, helper, collection, taken)
  throw new TypeError(`${name} takes ${wordsOf(taken)}${refusal}.`)
}

function findKind(collection: unknown): Kind | undefined {
  if (Array.isArray(collection)) {
    return KINDS.array
  }
  if (collection instanceof Map) {
    return KINDS.map
  }
  if (collection instanceof Set) {
    return KINDS.set
  }
  return isPlainObject(collection) ? KINDS.object : undefined
}

function isPlainObject(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const prototype: unknown = Object.getPrototypeOf(value)
  const isPlain = prototype === Object.prototype || prototype === null
  return isPlain && !(Symbol.iterator in value) && !(Symbol.asyncIterator in value)
}

/** 'an array, a Map or a plain object' */
function wordsOf(kinds: readonly Kind[]): string {
  const words = kinds.map((kind) => {
    return kind.word
  })
  return new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(words)
}
