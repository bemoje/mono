import type { DescriptorValue } from './DescriptorValue'
import type { ValueDescriptorAttributes } from './ValueDescriptorAttributes'

/**
 * A value property descriptor: its attributes and its value.
 */
export type ValueDescriptor<T> = ValueDescriptorAttributes & DescriptorValue<T>
