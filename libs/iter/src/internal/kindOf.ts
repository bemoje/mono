import type { Kind } from './Kind'
import { KINDS } from './KINDS'

/**
 * The kind of a collection that the function `name` was given. Another iterable is refused, and the message names the
 * form of the function (`helper`) for it, `map.iterable`, if it has one; so is a kind that is not `taken`.
 */
export function kindOf(
  name: string,
  helper: object,
  collection: object,
  taken: readonly Kind[] = Object.values(KINDS)
): Kind {
  const kind = findKind(collection)
  if (!kind) {
    throw new TypeError(iterableRefusal(name, helper, taken, !(Symbol.iterator in collection)))
  }
  if (!taken.includes(kind)) {
    throw new TypeError(`${name} does not take ${kind.word}.`)
  }
  return kind
}

/** `undefined` for any other iterable, sync or async. */
function findKind(collection: object): Kind | undefined {
  if (Array.isArray(collection)) {
    return KINDS.array
  }
  if (collection instanceof Map) {
    return KINDS.map
  }
  if (collection instanceof Set) {
    return KINDS.set
  }
  const isIterable = Symbol.iterator in collection || Symbol.asyncIterator in collection
  return isIterable ? undefined : KINDS.object
}

function iterableRefusal(name: string, helper: object, taken: readonly Kind[], isAsync: boolean): string {
  const word = isAsync ? 'an async iterable' : 'an iterable'
  const formName = iterableFormName(helper, isAsync)
  return formName
    ? `${name} takes ${wordsOf(taken)}: ${word} goes to ${name}.${formName}.`
    : `${name} takes ${wordsOf(taken)}, not ${word}.`
}

function iterableFormName(helper: object, isAsync: boolean): string | undefined {
  const names = isAsync ? ['asyncIterable', 'asyncIterables'] : ['iterable', 'iterables']
  return names.find((name) => {
    return name in helper
  })
}

/** 'an array, a Map or a plain object' */
function wordsOf(kinds: readonly Kind[]): string {
  const words = kinds.map((kind) => {
    return kind.word
  })
  return new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(words)
}
