import { AbstractMethodIdentifier } from './AbstractMethodIdentifier'
import type { AnyConstructor } from '@bemoje/types/AnyConstructor'
import type { FunctionPrototype } from '@bemoje/types/FunctionPrototype'
import type { MethodTargetType } from './MethodTargetType'

/**
 * Identifies methods on class prototypes for profiling purposes.
 */
export class PrototypeMethodIdentifier extends AbstractMethodIdentifier<{
  constructor: FunctionPrototype | AnyConstructor
}> {
  override get targetType(): MethodTargetType {
    return 'prototype'
  }
  override get parentName(): string {
    return `${this.target.constructor.name}.${this.targetType}`
  }
}
