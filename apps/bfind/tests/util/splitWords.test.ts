import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { splitWords } from '../../src/util/splitWords'

describe(splitWords.name, () => {
  it('should split on any whitespace, however much', () => {
    expect(splitWords('  a  b\tc\nd\r\n e ')).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('should give no word for nothing or only whitespace', () => {
    expect(splitWords('')).toEqual([])
    expect(splitWords(' \n\t')).toEqual([])
  })
})
