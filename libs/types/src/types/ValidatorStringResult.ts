/**
 * Return type of a failure reason predicate validator function
 * @see SyncReasonedValidator
 *
 * A reason for failed validation can be returned as string type.
 *
 * Literal type interpretation:
 * - Pass: `true` | `void`
 * - Fail: `string`
 */
export type ValidatorStringResult = string | true | void
