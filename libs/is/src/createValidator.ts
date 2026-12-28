/**
 * A function of the predicate's name and input that tells whether the input is valid, and has the validator methods.
 * The predicate is not changed.
 *
 * @example
 * const isString = createValidator(function isString(input) {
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
export function createValidator<
  // any: a predicate written with no type for its input takes anything
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  P extends (input: any) => boolean,
>(
  /** A guard function or validator returning a boolean. */
  predicate: P,
  options?: {
    /** Returns invalid input string representation for error messages' "got" part. */
    got?: (input: InputOf<P>) => string
  }
): ((input: InputOf<P>) => boolean) & Valid<P> {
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
      value: (input: InputOf<P>) => {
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

/** The type of the input of a predicate: `unknown` where it is written with no type. */
type InputOf<P> = P extends (input: infer Input) => boolean ? (IsAny<Input> extends true ? unknown : Input) : never

type IsAny<T> = 0 extends 1 & T ? true : false

/**
 * What `ensure` returns for an input of the type given: `never` where the guard leaves nothing of it, else that type
 * narrowed to what the predicate guards. A guard with a type parameter is read at its widest input, as TypeScript
 * cannot apply the type of a function to one type. No guard: the type given.
 */
type Ensured<P, Given> = P extends (input: Given) => input is never
  ? never
  : // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any: a guard of any input is read
    P extends (input: any) => input is infer Guarded
    ? Given & Guarded
    : Given

/**
 * The methods of a validator. Never constructed, as constructing a Function compiles code from text, which a
 * Content-Security-Policy forbids: `createValidator` gives its function this prototype.
 */
class Valid<P> extends Function {
  declare private readonly message: (input: InputOf<P>) => { expected: string; got: string }

  /**
   * Whether the input is valid: the same as calling the validator.
   */
  valid(input: InputOf<P>): boolean {
    return this(input)
  }

  /**
   * The validator, typed as the predicate: called, it narrows the type of the input as the predicate does.
   */
  get guard(): P {
    return this as unknown as P
  }

  /**
   * The TypeError that says what was expected and what was got, or `undefined` for a valid input.
   *
   * @param isValid Whether the input is valid, when that is known: the input is then not checked.
   */
  error<IsValid extends boolean>(
    input: InputOf<P>,
    isValid?: IsValid
  ): IsValid extends true ? undefined : IsValid extends false ? TypeError : TypeError | undefined {
    if (isValid === true || (isValid === undefined && this.valid(input))) {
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
   * The input, typed as the predicate guards it, when it is valid. Throws the TypeError of `error` otherwise.
   */
  ensure<Given extends InputOf<P>>(input: Given): Ensured<P, Given> {
    if (!this(input)) {
      throw this.error(input, false)
    }
    return input as Ensured<P, Given>
  }
}
