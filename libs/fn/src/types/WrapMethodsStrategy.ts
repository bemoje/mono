import type { GetterWrapper } from './GetterWrapper'
import type { MethodFilter } from './MethodFilter'
import type { MethodWrapper } from './MethodWrapper'
import type { SetterWrapper } from './SetterWrapper'

/**
 * Which methods, getters and setters of a target are wrapped, and how.
 */
export interface WrapMethodsStrategy<T extends object = object> {
  filter?: MethodFilter<T>
  onGetter?: GetterWrapper<T>
  onSetter?: SetterWrapper<T>
  onMethod?: MethodWrapper<T>
}
