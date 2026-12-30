import { describe } from 'vitest'
import { it } from 'vitest'
import { maxCommentLineLength } from '../src/maxCommentLineLength'

describe('max-comment-line-length', () => {
  it.todo('should refuse a line over the limit with a comment alone on it, and one with a comment after code')
  it.todo('should let a line of just the limit stand')
  it.todo('should let a directive, a block comment and a long line with slashes in a string stand')
  it.todo(
    'should report a comment of several lines once, at its first line, with the number and the length of each line that is too long'
  )
  it.todo(
    'should let a line stand whose web address is too long for a line of its own, and refuse it for a short one'
  )
  it.todo('should take the limit of the option max')
})
