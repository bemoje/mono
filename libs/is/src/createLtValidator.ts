import { isValidNumber } from './isValidNumber'

/**
 * Creates a validator function that checks if a value is a number less than the specified limit.
 */
export function createLtValidator(limit: number): (value: unknown) => value is number {
  function func(value: unknown): value is number {
    return isValidNumber(value) ? value < limit : false
  }
  Object.defineProperty(func, 'name', { configurable: true, value: `isLt${limit.toString()}` })
  return func
}
