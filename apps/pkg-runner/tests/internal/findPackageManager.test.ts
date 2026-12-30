import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import assert from 'node:assert'
import { findPackageManager } from '../../src/internal/findPackageManager'

describe(findPackageManager.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(findPackageManager('pnpm@10.0.0'), 'pnpm')
    }).not.toThrow()
  })

  it.each([
    ['yarn@1.22.22', 'yarn-classic'],
    ['yarn@4.19.0', 'yarn'],
    ['yarn@10.0.0', 'yarn'],
    ['npm@11.0.0', 'npm'],
    ['bun@1.0.0', 'npm'],
    [undefined, 'npm'],
  ])('should read %s as %s', (field, expected) => {
    expect(findPackageManager(field)).toBe(expected)
  })
})
