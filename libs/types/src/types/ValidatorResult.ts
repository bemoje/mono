import type { ValidatorBooleanResult } from './ValidatorBooleanResult'
import type { ValidatorStringResult } from './ValidatorStringResult'

/**
 * Union type for all possible validator return values.
 * @see ValidatorBooleanResult
 * @see ValidatorStringResult
 */
export type ValidatorResult = ValidatorBooleanResult | ValidatorStringResult
