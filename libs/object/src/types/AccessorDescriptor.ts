import type { PropertyAttributes } from './PropertyAttributes'

/**
 * An accessor property descriptor: its attributes and a getter, a setter, or both.
 */
export type AccessorDescriptor<V> = Omit<PropertyAttributes, 'writable'> &
  ({ get: () => V; set?: (value: V) => void } | { get?: () => V; set: (value: V) => void })
