import type { DescriptorGetter } from './DescriptorGetter'
import type { DescriptorSetter } from './DescriptorSetter'

/**
 * The accessors of a property descriptor that has both a getter and a setter.
 */
export type DescriptorBothAccessors<V> = DescriptorGetter<V> & DescriptorSetter<V>
