import assert from 'node:assert'
import { createOption } from '../src/internal/options/createOption'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isConfigurable } from '../src/isConfigurable'
import { it } from 'vitest'

describe(isConfigurable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(isConfigurable(createOption('--port <n>')), true, 'one of the user')
    }).not.toThrow()
  })

  it.each([
    createOption('--init', { action: () => {} }),
    createOption('--last', { hideFromConfig: true }),
    { ...createOption('--help'), builtin: true },
    createOption('--constructor <v>'),
  ])('should not be an option as $flags', (option) => {
    expect(isConfigurable(option)).toBe(false)
  })
})
