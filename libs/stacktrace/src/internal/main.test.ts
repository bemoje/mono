import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('main', () => {
  it('should turn pretty stack traces on when the file is loaded', async () => {
    const before = process.listeners('uncaughtException')
    await import('./main')
    const added = process.listeners('uncaughtException').filter((listener) => {
      return !before.includes(listener)
    })
    // taken off again, so an error after this test is not printed by it
    added.forEach((listener) => {
      return process.off('uncaughtException', listener)
    })
    expect(added).toHaveLength(1)
  })
})
