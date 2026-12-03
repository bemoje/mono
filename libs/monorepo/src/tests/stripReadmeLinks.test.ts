import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { stripReadmeLinks } from '../stripReadmeLinks'

describe(stripReadmeLinks.name, () => {
  it('should leave the bold name of a link to a file of the lib', () => {
    expect(stripReadmeLinks('- [**strRepeat**](./src/lib/strRepeat.ts): Repeats a string.')).toBe(
      '- **strRepeat**: Repeats a string.'
    )
  })

  it('should keep what comes after the link, also when it has parentheses', () => {
    expect(stripReadmeLinks('- [**round**](./src/round.ts): Rounds a number (half up).')).toBe(
      '- **round**: Rounds a number (half up).'
    )
  })

  it('should strip each link of a line by itself', () => {
    expect(stripReadmeLinks('[**a**](./a.ts) and [**b**](./b.ts)')).toBe('**a** and **b**')
  })

  it('should leave a link that is not bold as it is', () => {
    expect(stripReadmeLinks('See [the docs](https://example.com).')).toBe('See [the docs](https://example.com).')
  })
})
