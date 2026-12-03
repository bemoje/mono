import type { ParentRelationTypes } from '../ParentRelationTypes'

export type ParentingTargetConstructor<P extends object | null = object | null> = {
  parenting?: ParentRelationTypes<P>
} & typeof Function.prototype
