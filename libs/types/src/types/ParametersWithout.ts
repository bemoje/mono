import type { RemoveArrayElements } from './RemoveArrayElements'

/**
 * The parameters of a function without those at the given indices, a union in any order.
 * @example
 * ParametersWithout<(a: string, b: number, c: boolean) => void, 0 | 2> // [b: number]
 */
export type ParametersWithout<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends (...args: any[]) => any,
  Index extends number,
> = RemoveArrayElements<Parameters<T>, Index>
