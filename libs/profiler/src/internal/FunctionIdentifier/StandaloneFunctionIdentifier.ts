import { AbstractFunctionIdentifier } from './AbstractFunctionIdentifier'
import type { FunctionPrototype } from '@bemoje/types/FunctionPrototype'
import type { FunctionType } from './FunctionType'
import type { TargetType } from './TargetType'

/**
 * Identifies standalone functions for profiling purposes.
 */
export class StandaloneFunctionIdentifier extends AbstractFunctionIdentifier<FunctionPrototype> {
  override get targetType(): TargetType {
    return 'standalone'
  }
  override get type(): FunctionType {
    return 'function'
  }
  override get name(): string {
    return `${this.target.name}()`
  }
}
