import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { splitSelection } from '../lib/splitSelection'

describe(splitSelection.name, () => {
  it('should give nothing for no selection', () => {
    expect(splitSelection([])).toEqual({ include: [], exclude: [] })
  })

  it('should give the globs that take files as they are, in their order', () => {
    expect(splitSelection(['libs/b/**', 'libs/a/src/a.ts'])).toEqual({
      include: ['libs/b/**', 'libs/a/src/a.ts'],
      exclude: [],
    })
  })

  it('should take the ! off a glob that leaves files out, and give it also as what is below it', () => {
    expect(splitSelection(['!libs/a/src/a.ts', '!libs/b'])).toEqual({
      include: [],
      exclude: ['libs/a/src/a.ts', 'libs/a/src/a.ts/**', 'libs/b', 'libs/b/**'],
    })
  })

  it('should take the slash of a folder off, and not give a glob that ends in /** twice', () => {
    expect(splitSelection(['!libs/a/', '!libs/b/**'])).toEqual({
      include: [],
      exclude: ['libs/a', 'libs/a/**', 'libs/b/**'],
    })
  })

  it('should split a mix, and keep the order within each side', () => {
    expect(splitSelection(['libs/string/**', '!libs/string/old', 'apps/**', '!apps/x/'])).toEqual({
      include: ['libs/string/**', 'apps/**'],
      exclude: ['libs/string/old', 'libs/string/old/**', 'apps/x', 'apps/x/**'],
    })
  })
})
