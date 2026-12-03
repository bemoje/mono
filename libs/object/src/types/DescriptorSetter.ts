/**
 * The setter part of an accessor property descriptor.
 */
export type DescriptorSetter<V> = { set: (value: V) => void }
