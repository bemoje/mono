import type { RemoveArgument } from '@bemoje/types/RemoveArgument'
import type { TupleToObject } from 'type-fest'
import { setNameAndLength } from './setNameAndLength'

/**
 * Binds the arguments at the given indices, and returns a function that takes only the remaining ones and hands on its
 * `this`.
 * @throws a RangeError for an index that is no whole number from 0
 * @example
 * bindArgs((a: string, b: number, c: boolean) => [a, b, c], { 0: 'x', 2: true })(1) // ['x', 1, true]
 */
export function bindArgs<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends (...args: any[]) => any,
  // never: inferred for no index at all
  Index extends number = never,
>(
  fn: T,
  // The first part infers the indices, the second types the parameters of a callback
  boundArgs: { [K in Index]: Parameters<T>[K] } & Partial<TupleToObject<Parameters<T>>>
): RemoveArgument<T, Index> {
  const boundIndices = Object.keys(boundArgs).map(argumentIndexOf)
  const boundOfLength = boundIndices.filter((index) => {
    return index < fn.length
  })

  function bound(this: unknown, ...args: unknown[]): unknown {
    // Object.keys gives the lowest index first, so each is put in where it stays
    for (const index of boundIndices) {
      args.length = Math.max(args.length, index)
      args.splice(index, 0, boundArgs[index as Index])
    }
    return Reflect.apply(fn, this, args)
  }

  return setNameAndLength(fn, bound, -boundOfLength.length) as RemoveArgument<T, Index>
}

function argumentIndexOf(key: string): number {
  const index = Number(key)
  if (!Number.isInteger(index) || index < 0) {
    throw new RangeError(`The index of an argument must be a whole number from 0, got ${key}.`)
  }
  return index
}
