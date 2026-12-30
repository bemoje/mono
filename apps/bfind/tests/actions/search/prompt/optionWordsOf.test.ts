import { describe } from 'vitest'
import { it } from 'vitest'
import { optionWordsOf } from '../../../../src/actions/search/prompt/optionWordsOf'

describe(optionWordsOf.name, () => {
  it.todo(
    'should write each option with its values, a flag that is off by its negation, and none for an option without values'
  )
  it.todo('should write a value that starts with a dash in the word of its option')
  it.todo('should give words that are read as the same options')
  it.todo('should leave out what is none of the options')
})
