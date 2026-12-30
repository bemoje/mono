import { setNameAndLength } from './setNameAndLength'

/**
 * Converts a class method to a function that takes the 'this' context as its first argument.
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
