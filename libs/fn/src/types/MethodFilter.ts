import type { DescriptorMethodType } from './DescriptorMethodType'

/**
 * Decides whether wrapMethods wraps a method, getter or setter of the target.
 */
export type MethodFilter<T extends object = object> = (
  target: T,
  key: string | symbol,
  type: DescriptorMethodType,
  descriptor: PropertyDescriptor
) => boolean
