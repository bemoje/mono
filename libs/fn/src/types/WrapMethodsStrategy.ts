import type { GetterWrapper } from './GetterWrapper'
import type { MethodFilter } from './MethodFilter'
import type { MethodWrapper } from './MethodWrapper'
import type { SetterWrapper } from './SetterWrapper'

/**
 * What wrapMethods wraps, and how it wraps methods, getters and setters.
 */
export interface WrapMethodsStrategy<T extends object = object> {
  filter?: MethodFilter<T>
  onGetter?: GetterWrapper<T>
  onSetter?: SetterWrapper<T>
  onMethod?: MethodWrapper<T>
}
