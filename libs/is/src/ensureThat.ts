import type { IsAny } from 'type-fest'
import type { Validator } from './types/Validator'
import { ValidatorError } from './ValidatorError'
import type { ValidatorResult } from './types/ValidatorResult'
import { isPromise } from 'es-toolkit/predicate'
import { isString } from 'es-toolkit/predicate'

/**
 * Validates a value using the provided sync or async validator function(s).
 * If validation fails, an error is thrown with details about the failure.
 * Validators can return strings indicating the reason for failure, which will be included in the error message.
 *
 * @param value - The value to be validated.
 * @param validator - A single validator function or an array of validator functions to validate the value against.
 * @param options - Optional settings for validation, including negation and custom error handling.
 * @returns The original value if validation is successful; otherwise, an error is thrown.
 * @throws {ValidatorError} if validation fails, containing details about the input, expected outcome, and cause of failure.
 *
 * @example
 * ensureThat(42, Number.isInteger)
 * //=> 42
 * ensureThat(-3.142, [Number.isInteger, (n: number) => n > 0 ? true : 'Must be positive'])
 * // => throws ValidatorError { cause: { isInteger: false, '[1]': 'Must be positive' } }
 */
export function ensureThat<T extends Validator, V extends Parameters<T>[0]>(
  value: V,
  validator: T | T[],
  options?: { message?: string; negate?: boolean }
): Ensured<T, V> {
  const validators = [validator].flat(2) as T[]
  const retvals = validators.map((v) => {
    return v(value)
  })
  const isAsync = retvals.some(isPromise)

  if (isAsync) {
    return Promise.all(
      retvals.map(async (r) => {
        return await r
      })
    ).then((awaited) => {
      return handleResult(validators, awaited, value, options)
    }) as Ensured<T, V>
  } else {
    return handleResult(validators, retvals as ValidatorResult[], value, options) as Ensured<T, V>
  }
}

/**
 * A promise of the value where a validator is async, and either where one may give a promise or not. A validator that
 * returns `any`, or that only throws, counts as sync.
 */
type Ensured<T extends Validator, V> =
  'async' extends TimingOf<T> ? Promise<V> : 'either' extends TimingOf<T> ? V | Promise<V> : V

/** Of a union, as the validators of an array are, that of each. */
type TimingOf<T extends Validator> = T extends unknown
  ? [Extract<ReturnType<T>, Promise<unknown>>] extends [never]
    ? 'sync'
    : IsAny<ReturnType<T>> extends true
      ? 'sync'
      : [ReturnType<T>] extends [Promise<unknown>]
        ? 'async'
        : 'either'
  : never

function handleResult<T extends Validator, V extends Parameters<T>[0]>(
  validators: T[],
  retvals: ValidatorResult[],
  value: V,
  opts?: { message?: string; negate?: boolean }
) {
  const negate = !!opts?.negate
  const expected = !negate
  const causeEntries = validators
    .map((validator, i) => {
      const retval = retvals[i]
      const actual = isString(retval) ? false : !!retval
      const valid = actual === expected
      if (!valid) {
        const res = isString(retval) ? retval.trim() : actual
        const name = validator.name
        return [name || `[${i}]`, res]
      }
    })
    .filter((v): v is [string, string] => {
      return !!v
    })

  if (!causeEntries.length) {
    return value as Parameters<T>[0]
  }

  const message =
    opts?.message?.trim() ||
    [
      `Expected [${validators
        .map((o, i) => {
          return o.name || `[${i}]`
        })
        .join(', ')}]`,
      `to return '${expected}'`,
      `for input: '${String(value).slice(0, 30)}'`,
    ]
      .filter(Boolean)
      .join(' ')

  throw new ValidatorError(message, { input: value, negate: negate, cause: Object.fromEntries(causeEntries) })
}
