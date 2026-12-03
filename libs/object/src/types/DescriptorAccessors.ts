import type { DescriptorBothAccessors } from './DescriptorBothAccessors'
import type { DescriptorGetter } from './DescriptorGetter'
import type { DescriptorSetter } from './DescriptorSetter'

/**
 * The accessors of an accessor property descriptor: a getter, a setter, or both.
 */
export type DescriptorAccessors<V> = DescriptorGetter<V> | DescriptorSetter<V> | DescriptorBothAccessors<V>
