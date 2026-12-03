/**
 * The getter part of an accessor property descriptor.
 */
export type DescriptorGetter<V> = { get: () => V }
