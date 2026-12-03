import type { AccessorsDescriptorAttributes } from './AccessorsDescriptorAttributes'
import type { DescriptorAccessors } from './DescriptorAccessors'

/**
 * An accessor property descriptor: its attributes and a getter, a setter, or both.
 */
export type AccessorDescriptor<T> = AccessorsDescriptorAttributes & DescriptorAccessors<T>
