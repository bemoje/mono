import type { DescriptorMethodType } from './DescriptorMethodType'

/**
 * Decides whether a method, getter or setter of the target is wrapped.
 */
export type MethodFilter<T extends object = object> = (
  target: T,
  key: string | symbol,
  type: DescriptorMethodType,
  descriptor: PropertyDescriptor
) => boolean
