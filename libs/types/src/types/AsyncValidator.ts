import type { AsyncPredicateValidator } from './AsyncPredicateValidator'
import type { AsyncReasonedValidator } from './AsyncReasonedValidator'

/**
 * An async validator function.
 * @see AsyncPredicateValidator
 * @see AsyncReasonedValidator
 */
export type AsyncValidator = AsyncPredicateValidator | AsyncReasonedValidator
