import { expect } from 'vitest'

export function expectRangeError(action: () => unknown, messagePart: string): void {
  expect(action).toThrow(RangeError)
  expect(action).toThrow(messagePart)
}
