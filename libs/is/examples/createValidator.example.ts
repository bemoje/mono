import { createValidator } from '../src/createValidator'
import type { TChar } from '@bemoje/types/TChar'

export default function example() {
  const isString = createValidator(function isString(input: unknown) {
    return typeof input === 'string'
  })

  const str = 'bob'
  console.log({ input: str })
  console.log('isString(str):', isString(str))
  console.log('isString.valid(str):', isString.valid(str))
  console.log('isString.guard(str):', isString.guard(str))
  console.log('isString.error(str):', isString.error(str))
  console.log('isString.ensure(str):', isString.ensure(str))
  console.log()

  const int = 23
  console.log({ input: int })
  console.log('isString(int):', isString(int))
  console.log('isString.valid(int):', isString.valid(int))
  console.log('isString.guard(int):', isString.guard(int))
  console.log('isString.error(int):', isString.error(int))
  // throws:
  // console.log('isString.ensure(int):', isString.ensure(int))

  //
  // expect other input type
  //

  const isChar = createValidator(function isChar<T extends string>(input: T): input is TChar<T> {
    return input.length === 1
  })
  const char = isChar.ensure('a')
  console.log('isChar:', char)
}

if (import.meta.main) {
  example()
}
