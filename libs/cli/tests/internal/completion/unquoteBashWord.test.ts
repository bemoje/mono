import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { unquoteBashWord } from '../../../src/internal/completion/unquoteBashWord'

describe(unquoteBashWord.name, () => {
  it('should drop a lone backslash at the end of the word', () => {
    expect(unquoteBashWord('a\\')).toBe('a')
  })
})
