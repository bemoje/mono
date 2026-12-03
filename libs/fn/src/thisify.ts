import type { Any } from '@bemoje/types/Any'
import { setNameAndLength } from './setNameAndLength'

/**
 * Converts a function to a class method by making the 'this' context the first argument.
 */
export function thisify<T, Args extends Any[], Ret>(
  fn: (target: T, ...args: Args) => Ret
): (this: T, ...args: Args) => Ret {
  return setNameAndLength(
    fn,
    function f(this: T, ...args: Args): Ret {
      return fn(this, ...args)
    },
    -1
  )
}
