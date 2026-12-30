import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { stripReadmeLinks } from '../../../src/lib/build/stripReadmeLinks'

describe(stripReadmeLinks.name, () => {
  it('should keep what comes after the link, also when it has parentheses', () => {
    expect(stripReadmeLinks('- [**round**](./src/round.ts): Rounds a number (half up).')).toBe(
      '- **round**: Rounds a number (half up).'
    )
  })

  it('should strip each link of a line by itself', () => {
    expect(stripReadmeLinks('[**a**](./a.ts) and [**b**](./b.ts)')).toBe('**a** and **b**')
  })
})
