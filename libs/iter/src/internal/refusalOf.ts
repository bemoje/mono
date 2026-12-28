import type { Kind } from './Kind'
import { KINDS } from './KINDS'

/**
 * Why the function `name` refuses what is of no kind, and what to give instead: the end of the sentence that starts
 * with what it takes.
 */
export function refusalOf(name: string, helper: object, refused: unknown, taken: readonly Kind[]): string {
  const lookalike = lookalikeOf(refused, taken)
  if (lookalike) {
    return `, not an object that is like a ${lookalike} but is none: give new ${lookalike}(object)`
  }
  const word = wordOf(refused, taken)
  const formName = iterableFormName(helper, refused)
  if (formName) {
    return `: ${word} goes to ${name}.${formName}`
  }
  const isSpreadable = isIterable(refused) && taken.includes(KINDS.array)
  return isSpreadable ? `, not ${word}: spread it into one, [...values]` : `, not ${word}`
}

/** The class that an object has the methods of, but is no instance of, when an instance would be taken. */
function lookalikeOf(refused: unknown, taken: readonly Kind[]): 'Map' | 'Set' | undefined {
  if (!isObject(refused) || !isIterable(refused) || !('has' in refused && 'size' in refused)) {
    return undefined
  }
  if ('get' in refused) {
    return taken.includes(KINDS.map) ? 'Map' : undefined
  }
  return taken.includes(KINDS.set) ? 'Set' : undefined
}

function iterableFormName(helper: object, refused: unknown): string | undefined {
  const names = [
    ...(isIterable(refused) ? ['iterable', 'iterables'] : []),
    ...(isAsyncIterable(refused) ? ['asyncIterable', 'asyncIterables'] : []),
  ]
  return names.find((name) => {
    return name in helper
  })
}

function wordOf(refused: unknown, taken: readonly Kind[]): string {
  if (refused === null || refused === undefined) {
    return `${refused}: for none, give an empty one`
  }
  if (!isObject(refused)) {
    return `a ${typeof refused}`
  }
  if (isIterable(refused)) {
    return 'an iterable'
  }
  return isAsyncIterable(refused) ? 'an async iterable' : wordOfInstance(refused, taken)
}

/** 'an instance of Date', and what to do where there is something to do: its own fields are an object, if one is taken. */
function wordOfInstance(object: object, taken: readonly Kind[]): string {
  if (object instanceof Promise) {
    return 'a Promise: await it first'
  }
  const className: unknown = object.constructor?.name
  const isNamed = typeof className === 'string' && className !== '' && className !== 'Object'
  const word = isNamed ? `an instance of ${className}` : 'an object with another prototype'
  const isSpreadable = taken.includes(KINDS.object) && Object.keys(object).length > 0
  return isSpreadable ? `${word}: spread it for its own fields, { ...object }` : word
}

function isIterable(value: unknown): boolean {
  return typeof value === 'string' || (isObject(value) && Symbol.iterator in value)
}

function isAsyncIterable(value: unknown): boolean {
  return isObject(value) && Symbol.asyncIterator in value
}

function isObject(value: unknown): value is object {
  return typeof value === 'function' || (typeof value === 'object' && value !== null)
}
