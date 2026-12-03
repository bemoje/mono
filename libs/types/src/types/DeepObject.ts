import type { DeepArray } from './DeepArray'

/**
 * Recursively defined object with objects+arrays with values of a given type V.
 */
export type DeepObject<V, K extends PropertyKey = PropertyKey> = {
  [_ in K]?: V | DeepObject<V, K> | DeepArray<V, K> | V[]
}
