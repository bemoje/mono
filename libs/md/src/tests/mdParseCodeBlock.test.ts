import { mdParseCodeBlock } from '../mdParseCodeBlock'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(mdParseCodeBlock.name, () => {
  it.todo('should pass the examples')

  describe('block', () => {
    it.todo('should parse the language and the code')
    it.todo('should give undefined as the language when there is none')
    it.todo('should keep the lines of a code of several lines')
    it.todo('should take the first of two code blocks, without the text between them')
    it.todo('should find a block with text before and after it')
    it.todo('should give an empty code for an empty block, with and without a blank line')
    it.todo('should run a block that is not closed to the end of the text')
    it.todo('should read \\r\\n and \\r as line endings, and give the code with \\n')
    it.todo('should find a block on the first line behind a byte order mark')
    it.todo('should throw when there is no code block, and for an empty text')
    it.todo('should throw for backticks within a line, as for inline code on one line')
  })

  describe('language', () => {
    it.todo('should take a language of any characters, as c++')
    it.todo('should take the first word behind the fence, as ts of ts title="x"')
    it.todo('should take a language that spaces stand before')
    it.todo('should take a backtick in the language of a tilde fence')
  })

  describe('fence', () => {
    it.todo('should read a fence of tildes, and one longer than three')
    it.todo(
      'should keep a shorter fence, a fence of the other character and a fence with words behind it in the code'
    )
    it.todo('should end at a longer fence, and at one with spaces behind it')
    it.todo('should end at a closing fence indented up to three spaces, not four')
    it.todo('should read an opening fence indented up to three spaces, not four')
    it.todo('should take away from each line of the code as much indentation as the opening fence has, not more')
    it.todo('should keep a tab at the start of a line whole, also when the opening fence is indented')
  })

  describe('code', () => {
    it.todo('should take away only the blank lines before and after the code')
    it.todo('should keep the indentation of the first line and the spaces at the end of the last')
    it.todo('should keep the blank lines within the code')
  })
})
