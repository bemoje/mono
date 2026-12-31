import { ensureThat } from './ensureThat'
import { isEveryElement } from './internal/isEveryElement'
import { isNamedFunctionArray } from './isNamedFunctionArray'

/**
 * Creates a validator function that checks whether the input is an array where all elements are valid according to every validator provided.
 *
 * @throws TypeError - if no name is provided and not all validators are named functions.
 */
export function IsArrayWhereEach<O>(
  validators: readonly ((value: O) => boolean)[],
  /** Made from the names of the validators when left out. */
  name?: string
): (array: unknown) => boolean {
  if (!name) {
    ensureThat(validators, isNamedFunctionArray)
    name = `isArrayWhereEach${validators
      .map((fun) => {
        return fun.name[0].toUpperCase() + fun.name.slice(1)
      })
      .join('And')}`
  }
  const result = function (array: unknown): boolean {
    return (
      Array.isArray(array) &&
      isEveryElement(array, (value) => {
        return validators.every((isValid) => {
          return isValid(value)
        })
      })
    )
  }
  Object.defineProperty(result, 'name', { value: name })
  return result
}
