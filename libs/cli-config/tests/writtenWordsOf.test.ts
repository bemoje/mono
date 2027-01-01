import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { writtenWordsOf } from '../src/writtenWordsOf'

describe(writtenWordsOf.name, () => {
  it('should give the words as they are written, one in quotes with them', () => {
    expect(writtenWordsOf(`-f 'a b'  "c" d`)).toEqual(['-f', `'a b'`, '"c"', 'd'])
  })

  it('should give a word whose quote nothing closes as it is', () => {
    expect(writtenWordsOf(`a 'b`)).toEqual(['a', `'b`])
  })

  it('should give no word for nothing', () => {
    expect(writtenWordsOf(' ')).toEqual([])
  })
})
