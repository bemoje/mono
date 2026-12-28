import type { Kind } from './Kind'
import { KINDS } from './KINDS'
import { isAsyncIterable } from './isAsyncIterable'
import { isIterable } from './isIterable'
import { wordOf } from './wordOf'

/**
 * Why the function `name` refuses what is of no kind, and what to give instead: the end of the sentence that starts
 * with what it takes.
 */
export function refusalOf(name: string, helper: object, refused: unknown, taken: readonly Kind[]): string {
  const lookalike = lookalikeOf(refused, taken)
  if (lookalike) {
    return `, not an object that is like a ${lookalike} but is none: give new ${lookalike}(object)`
  }
  const formName = iterableFormName(helper, refused)
  return formName
    ? `: ${wordOf(refused)} goes to ${name}.${formName}`
    : `, not ${wordOf(refused)}${wayToSpread(refused, taken)}`
}

/** The class that an object has the methods of, but is no instance of, when an instance would be taken. */
function lookalikeOf(refused: unknown, taken: readonly Kind[]): 'Map' | 'Set' | undefined {
  if (!isIterable(refused) || typeof refused === 'string' || !('has' in refused && 'size' in refused)) {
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

/** How an iterable is made an array, and the own fields of an instance an object, where one is taken. */
function wayToSpread(refused: unknown, taken: readonly Kind[]): string {
  if (isIterable(refused)) {
    return taken.includes(KINDS.array) ? ': spread it into one, [...values]' : ''
  }
  const isInstance = typeof refused === 'object' && refused !== null && !(refused instanceof Promise)
  const hasFields = isInstance && !isAsyncIterable(refused) && Object.keys(refused).length > 0
  return hasFields && taken.includes(KINDS.object) ? ': spread it for its own fields, { ...object }' : ''
}
