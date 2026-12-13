import { AbstractMethodIdentifier } from './AbstractMethodIdentifier'
import type { MethodTargetType } from './MethodTargetType'
import type { MethodType } from './MethodType'
import { setNonEnumerable } from '@bemoje/object/setNonEnumerable'

/**
 * Identifies methods within module objects for profiling purposes.
 */
export class ModuleMethodIdentifier extends AbstractMethodIdentifier<object> {
  constructor(
    readonly parentName: string,
    target: object,
    key: string | symbol,
    type: MethodType = 'method'
  ) {
    super(target, key, type)
    setNonEnumerable(this, 'parentName')
  }
  override get targetType(): MethodTargetType {
    return 'module'
  }
}
