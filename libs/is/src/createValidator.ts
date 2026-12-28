/**
 * A function of the predicate's name that validates as it does and has the validator methods. The predicate is not
 * changed.
 *
 * @example
 * const isString = createValidator<string>(function isString(input) {
 *   return typeof input === 'string'
 * })
 *
 * const str = 'bob'
 * console.log({ input: str })
 * console.log('isString(str):', isString(str))
 * console.log('isString.valid(str):', isString.valid(str))
 * console.log('isString.guard(str):', isString.guard(str))
 * console.log('isString.error(str):', isString.error(str))
 * console.log('isString.ensure(str):', isString.ensure(str))
 * console.log()
 *
 * const int = 23
 * console.log({ input: int })
 * console.log('isString(int):', isString(int))
 * console.log('isString.valid(int):', isString.valid(int))
 * console.log('isString.guard(int):', isString.guard(int))
 * console.log('isString.error(int):', isString.error(int))
 * console.log('isString.ensure(int):', isString.ensure(int))
 */
export function createValidator<T = never>(
  /** A guard function or validator returning a boolean. */
  predicate: ((input: unknown) => boolean) | ((input: unknown) => input is typeof input & T),
  options?: {
    /** Returns invalid input string representation for error messages' "got" part. */
    got?: (input: unknown) => string
  }
): T extends never ? never : ((input: unknown) => boolean) & Valid<T> {
  if (!predicate.name) {
    throw new TypeError('Predicate function must be a named function.')
  }
  const got = options?.got
  const validator = (input: unknown): boolean => {
    return predicate(input)
  }
  Object.defineProperties(validator, {
    name: { value: predicate.name },
    message: {
      value: (input: unknown) => {
        return { expected: predicate.name, got: (got ?? textOf)(input) }
      },
    },
  })
  return Object.setPrototypeOf(validator, Valid.prototype)
}

function textOf(input: unknown): string {
  const NO_CLASS = 'object'
  return typeof input === 'object' && input !== null
    ? ((input.constructor as { name?: string } | undefined)?.name ?? NO_CLASS)
    : String(input).slice(0, 15)
}

/**
 * The methods of a validator. Never constructed, as constructing a Function compiles code from text, which a
 * Content-Security-Policy forbids: `createValidator` gives its function this prototype.
 */
class Valid<T> extends Function {
  declare private readonly message: (input: unknown) => { expected: string; got: string }

  /**
   * Whether the input is valid: the same as calling the validator.
   */
  valid(input: unknown): boolean {
    return this(input)
  }

  /**
   * As `valid`, and narrows the type of the input.
   */
  guard(input: unknown): input is T {
    return this(input)
  }

  /**
   * The TypeError that says what was expected and what was got, or `undefined` for a valid input.
   *
   * @param isValid Whether the input is valid, when that is known: the input is then not checked.
   */
  error<IsValid extends boolean>(
    input: unknown,
    isValid?: IsValid
  ): IsValid extends true ? undefined : IsValid extends false ? TypeError : TypeError | undefined {
    if (isValid === true || (isValid === undefined && this.guard(input))) {
      return undefined as IsValid extends true
        ? undefined
        : IsValid extends false
          ? TypeError
          : TypeError | undefined
    }
    const message = this.message(input)
    return new TypeError(`Expected: ${message.expected}. Got: ${message.got}.`) as IsValid extends true
      ? undefined
      : IsValid extends false
        ? TypeError
        : TypeError | undefined
  }

  /**
   * The input, typed, when it is valid. Throws the TypeError of `error` otherwise.
   */
  ensure(input: unknown): T {
    if (!this(input)) {
      throw this.error(input, false)
    }
    return input as T
  }
}
