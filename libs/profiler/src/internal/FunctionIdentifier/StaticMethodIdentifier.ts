import { AbstractMethodIdentifier } from './AbstractMethodIdentifier'
import type { AnyConstructor } from '@bemoje/types/AnyConstructor'
import type { FunctionPrototype } from '@bemoje/types/FunctionPrototype'
import type { MethodTargetType } from './MethodTargetType'

/**
 * Identifies static methods on classes for profiling purposes.
 */
export class StaticMethodIdentifier extends AbstractMethodIdentifier<FunctionPrototype | AnyConstructor> {
  override get targetType(): MethodTargetType {
    return 'static'
  }
  override get parentName(): string {
    return this.target.name
  }
}
