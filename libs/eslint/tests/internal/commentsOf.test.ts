import { commentsOf } from '../../src/internal/commentsOf'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(commentsOf.name, () => {
  it.todo('should give the kind, the place, the lines and the text without its marks of each comment')
  it.todo('should join line comments that follow each other alone on their lines, and no others')
  it.todo('should keep a directive apart from the line comments around it, with its rules and its reason')
  it.todo('should leave out the first line that names the program of a script')
  it.todo(
    'should say what a comment is on: what starts on the next line, or what ends on its line when it is trailing'
  )
  it.todo(
    'should put a comment on nothing before a blank line, before another block comment, in an empty block and at the end of a file'
  )
  it.todo('should say the innermost node around a comment, and the program when there is none')
  it.todo('should give only the comments of the scripts of a component')
})
