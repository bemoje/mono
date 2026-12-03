import type { ValidatorStringResult } from './ValidatorStringResult'

/**
 * A sync failure reason predicate validator function.
 * @see ValidatorStringResult
 */
export type SyncReasonedValidator = (...args: any[]) => ValidatorStringResult
