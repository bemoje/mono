import type { Kind } from './Kind'
import { KINDS } from './KINDS'

/**
 * The kind of a collection that the function `name` was given. Another iterable is refused, and the message names the
 * form of the function (`helper`) for it, `map.iterable`, if it has one; so is an object that is not plain, such as a
 * Promise or an instance of a class, and a kind that is not `taken`.
 */
export function kindOf(
  name: string,
  helper: object,
  collection: object,
  taken: readonly Kind[] = Object.values(KINDS)
): Kind {
  const kind = findKind(collection)
  if (kind && taken.includes(kind)) {
    return kind
  }
  throw new TypeError(
    !kind && isIterable(collection)
      ? iterableRefusal(name, helper, taken, !(Symbol.iterator in collection))
      : `${name} takes ${wordsOf(taken)}, not ${kind?.word ?? wordOfInstance(collection)}.`
  )
}

/** `undefined` for any other iterable, sync or async, and for an object that is not plain. */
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
  return !isIterable(collection) && isPlainObject(collection) ? KINDS.object : undefined
}

function isIterable(collection: object): boolean {
  return Symbol.iterator in collection || Symbol.asyncIterator in collection
}

function isPlainObject(object: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(object)
  return prototype === Object.prototype || prototype === null
}

/** 'an instance of Date', and what to do where there is something to do. */
function wordOfInstance(object: object): string {
  if (object instanceof Promise) {
    return 'a Promise: await it first'
  }
  const className: unknown = object.constructor?.name
  const isNamed = typeof className === 'string' && className !== '' && className !== 'Object'
  const word = isNamed ? `an instance of ${className}` : 'an object with another prototype'
  return Object.keys(object).length > 0 ? `${word}: spread it for its own fields, { ...object }` : word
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
