import type { ValidatorBooleanResult } from './ValidatorBooleanResult'

/**
 * An async boolean predicate validator function.
 * @see ValidatorBooleanResult
 */
export type AsyncPredicateValidator = (...args: any[]) => Promise<ValidatorBooleanResult>
