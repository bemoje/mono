import { describe } from 'vitest'
import { it } from 'vitest'

describe('tsdoc-tags', () => {
  it.todo('should refuse a tag that is not allowed, with the list of those that are')
  it.todo('should refuse a tag with the reason the options give for it')
  it.todo('should refuse a tag with a type, and let a default, a link and an example that open with a brace stand')
  it.todo('should let the tags allowed by default stand, also with only refused ones in the options')
  it.todo(
    'should read no tag in a fenced block, in the middle of a line, in a directive and in a comment of another kind'
  )
  it.todo('should report a comment once, at its first line')
})
