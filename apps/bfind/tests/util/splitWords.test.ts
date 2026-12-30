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

  it.todo('should take a word in quotes to the next same quote before whitespace or the end, without the quotes')
  it.todo('should keep a quote that does not start a word, and one in quotes that whitespace does not follow')
  it.todo('should keep every backslash as it is')
  it.todo('should give an empty word for empty quotes')
  it.todo('should throw for a word whose quote nothing closes, naming it')
  it.todo('should cut the --text preset with a regex in quotes into the words the terminal gives')
  it.todo('should cut the preset of --basename with a glob in quotes into the words the terminal gives')
})
