import type { SyncPredicateValidator } from './SyncPredicateValidator'
import type { SyncReasonedValidator } from './SyncReasonedValidator'

/**
 * A sync validator function.
 * @see SyncPredicateValidator
 * @see SyncReasonedValidator
 */
export type SyncValidator = SyncPredicateValidator | SyncReasonedValidator
