/**
 * Return type of a boolean predicate validator function
 * @see SyncPredicateValidator
 *
 * Literal type interpretation:
 * - Pass: `true`
 * - Fail: `void | false`
 */
export type ValidatorBooleanResult = boolean | true | false | void
