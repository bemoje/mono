import type { RemoveArrayElements } from './RemoveArrayElements'
import type * as example from '../../examples/ParametersWithout.example'

/**
 * The parameters of a function without those at the given indices, a union in any order.
 *
 * @see {@link example}
 */
export type ParametersWithout<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends (...args: any[]) => any,
  Index extends number,
> = RemoveArrayElements<Parameters<T>, Index>
