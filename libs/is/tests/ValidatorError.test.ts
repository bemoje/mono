import { ValidatorError } from '../src/ValidatorError'
import { strict as assert } from 'assert'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(ValidatorError.name, () => {
  it('examples', () => {
    // should set properties from constructor
    const err = new ValidatorError('fail', { input: 123, negate: true, cause: { foo: false, bar: 'bad' } })
    assert.equal(err.message, 'fail', 'message')
    assert.equal(err.input, 123, 'input')
    assert.equal(err.expected, false, 'expected')
    assert.deepEqual(err.cause, { foo: false, bar: 'bad' }, 'cause')
    assert.equal(err.name, 'ValidatorError', 'name')
  })

  it('defaults expected to true if negate is not set', () => {
    const err = new ValidatorError('fail', { input: 1 })
    assert.equal(err.expected, true, 'expected')
  })

  it('works with no data', () => {
    const err = new ValidatorError('fail')
    assert.equal(err.message, 'fail', 'message')
    assert.equal(err.expected, true, 'expected')
    assert.equal(err.input, undefined, 'input')
    assert.equal(err.cause, undefined, 'cause')
  })

  it('should type the input as the validator takes it', () => {
    expectTypeOf<ValidatorError<(input: string) => boolean>['input']>().toEqualTypeOf<string | undefined>()
    expectTypeOf(new ValidatorError('fail').input).toBeAny()
    // @ts-expect-error a function that returns a number validates nothing
    expectTypeOf<ValidatorError<(input: string) => number>>()
  })
})
