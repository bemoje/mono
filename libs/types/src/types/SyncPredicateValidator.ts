import type { ValidatorBooleanResult } from './ValidatorBooleanResult'

/**
 * A sync boolean predicate validator function.
 * @see ValidatorBooleanResult
 */
export type SyncPredicateValidator = (...args: any[]) => ValidatorBooleanResult
