import { setNameAndLength } from './setNameAndLength'

/**
 * Converts a function from a class method by by making the first argument take the place of the 'this' context.
 * The reverse of @see thisify.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function dethisify<T extends object, Args extends any[], Ret>(
  fn: (this: T, ...args: Args) => Ret
): (target: T, ...args: Args) => Ret {
  return setNameAndLength(
    fn,
    function (target: T, ...args: Args): Ret {
      return fn.apply(target, args) as Ret
    },
    1
  )
}
