import type { ValidatorStringResult } from './ValidatorStringResult'

/**
 * An async failure reason predicate validator function.
 * @see ValidatorStringResult
 */
export type AsyncReasonedValidator = (...args: any[]) => Promise<ValidatorStringResult>
