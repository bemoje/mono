import type { RemoveArrayElements } from '@bemoje/types/RemoveArrayElements'
import type { TupleToObject } from 'type-fest'
import type { UnionToTuple } from 'type-fest'
import { range } from 'es-toolkit/math'
import { setNameAndLength } from './setNameAndLength'

/**
 * Binds specified arguments to the provided function, returning a new function that requires
 * only the remaining arguments at call time.
 *
 * @typeParam T - The type of the function to be invoked with bound and unbound arguments.
 * @typeParam BoundArgs - A partial mapping of indices in `Parameters<T>` to their bound values.
 *
 * @param fn - The original function whose arguments need to be partially applied.
 * @param boundArgs - An object mapping argument indices to their respective bound values.
 *
 * @returns A function that, when invoked, applies both bound and unbound arguments in the correct order.
 */
export function bindArgs<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends (...args: any[]) => any,
  BoundArgs extends Partial<TupleToObject<Parameters<T>>>,
>(fn: T, boundArgs: BoundArgs) {
  type NewArgs = RemoveArrayElements<
    Parameters<T>,
    // @ts-expect-error
    UnionToTuple<Extract<keyof BoundArgs, number>>
  >
  const boundIndices = Object.keys(boundArgs).map(Number)
  const lastIndex = Math.max(fn.length - 1, ...boundIndices)
  const indices = range(0, lastIndex + 1)

  let offset = 0
  const argGetters = indices.map((index) => {
    const isBound = Object.hasOwn(boundArgs, index)
    const boundIndex = index as keyof BoundArgs
    const unboundIndex = index - (isBound ? offset++ : offset)
    return isBound
      ? () => {
          return boundArgs[boundIndex]
        } //
      : (args: NewArgs) => {
          return args[unboundIndex]
        }
  })

  return setNameAndLength(
    fn,
    (...args: NewArgs): ReturnType<T> => {
      return fn(
        ...argGetters.map((get) => {
          return get(args)
        })
      )
    },
    boundIndices.length * -1
  )
}
