import type { RemoveArgument } from '@bemoje/types/RemoveArgument'
import { bindArgs } from './bindArgs'

/**
 * Binds the argument at the given index, and returns a function that takes only the remaining ones and hands on its
 * `this`.
 */
export function bindArg<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends (...args: any[]) => any,
  Index extends number,
>(fn: T, boundArgIndex: Index, boundArgValue: Parameters<T>[Index]): RemoveArgument<T, Index> {
  // The parameters hold the value to the index: TypeScript types a computed key as any number
  return bindArgs<T, Index>(fn, { [boundArgIndex]: boundArgValue } as Parameters<typeof bindArgs<T, Index>>[1])
}
