import type { Any } from '@bemoje/types/Any'
import type { DescriptorValue } from './DescriptorValue'
import type { ValueDescriptorAttributes } from './ValueDescriptorAttributes'

/**
 * A value property descriptor with a value of type V.
 */
export type TypedValuePropertyDescriptor<V = unknown> = ValueDescriptorAttributes &
  DescriptorValue<V> &
  ThisType<Any>
