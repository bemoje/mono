import { mdWrapCodeBlock } from '../mdWrapCodeBlock'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(mdWrapCodeBlock.name, () => {
  it.todo('should pass the examples')

  describe('wrapping', () => {
    it.todo('should wrap code in a fenced block')
    it.todo('should write the language behind the opening fence')
    it.todo('should write no language for an empty one')
    it.todo('should wrap an empty code as one empty line')
    it.todo('should take away the blank lines before and after the code, and those of spaces only')
    it.todo('should keep the indentation of the first line and the spaces at the end of the last')
    it.todo('should write \\r\\n and \\r in the code as \\n')
  })

  describe('fence', () => {
    it.todo('should use a longer fence than a fence of backticks that the code holds, also an indented one')
    it.todo('should use a longer fence than the longest of several that the code holds')
    it.todo('should keep three backticks for backticks within a line, tildes, or a fence indented four spaces')
    it.todo(
      'should use tildes for a language that holds a backtick, longer than a tilde fence that the code holds'
    )
    it.todo('should put a space before a language that starts with a tilde and holds a backtick')
    it.todo('should throw for a language with a line break, \\n or \\r')
  })

  describe('round trip with mdParseCodeBlock', () => {
    it.todo('should give back the code and the language')
    it.todo('should give back a code that holds a code block')
    it.todo('should give back an empty code, and no language as undefined')
    it.todo('should give back only the first word of a language of several words')
    it.todo('should give back a language that holds a backtick')
  })
})
