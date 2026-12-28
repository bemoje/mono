import type { ValidatorResult } from './ValidatorResult'

/**
 * Tells whether an input is valid, or the reason why it is not, sync or async.
 */
// any: a validator with no type for its input takes anything
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Validator<Input = any> = (input: Input) => ValidatorResult | Promise<ValidatorResult>
