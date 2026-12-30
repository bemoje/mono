import { describe } from 'vitest'
import { it } from 'vitest'
import { noBannerComments } from '../src/noBannerComments'

describe('no-banner-comments', () => {
  it.todo('should refuse a line that opens with a row of marks, one that closes with it, and one of marks alone')
  it.todo('should refuse a banner in a block comment and in a TSDoc')
  it.todo('should let the operator of three marks at one end of a sentence, an arrow and a glob stand')
  it.todo('should let an example stand')
})
