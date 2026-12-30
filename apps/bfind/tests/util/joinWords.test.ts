import { describe } from 'vitest'
import { it } from 'vitest'
import { joinWords } from '../../src/util/joinWords'

describe(joinWords.name, () => {
  it.todo(
    'should write words as a line, in quotes only where a word has whitespace, is empty or starts with a quote'
  )
  it.todo('should take double quotes for a word that single quotes cannot hold')
  it.todo('should give a line that splitWords cuts into the same words')
  it.todo('should throw for a word that neither quote can hold, naming it')
})
