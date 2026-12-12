import { contentTermsOf } from '../actions/search/content/contentTerms'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { regexProblem } from '../actions/search/content/contentTerms'

describe(contentTermsOf.name, () => {
  it('should give a term as written the regex that finds any of its alternatives as they are, in any case', () => {
    expect(contentTermsOf({ file: ['a.b|c(', 'Foo'] })).toEqual([
      { regex: /a\.b|c\(/im, alternatives: ['a.b', 'c('] },
      { regex: /Foo/im, alternatives: ['Foo'] },
    ])
  })

  it('should leave out a term as written that has no alternative', () => {
    expect(contentTermsOf({ file: ['|', 'a'] })).toEqual([{ regex: /a/im, alternatives: ['a'] }])
  })

  it('should give a regex as it is written, after the terms as written', () => {
    expect(contentTermsOf({ regex: ['^a.b$', 'x|y'], file: ['z'] })).toEqual([
      { regex: /z/im, alternatives: ['z'] },
      { regex: /^a.b$/im },
      { regex: /x|y/im },
    ])
  })

  it('should give no terms without options of the content', () => {
    expect(contentTermsOf({ path: ['a'] })).toEqual([])
  })

  it('should throw for a regex that is none', () => {
    expect(() => {
      return contentTermsOf({ regex: ['a('] })
    }).toThrow(SyntaxError)
  })
})

describe(regexProblem.name, () => {
  it('should say what is wrong with the first regex that is none', () => {
    expect(regexProblem({ regex: ['ok', 'a(', '['] })).toBe(
      'SyntaxError: Invalid regular expression: /a(/im: Unterminated group'
    )
  })

  it('should say nothing when every regex is one, or there is none', () => {
    expect(regexProblem({ regex: ['a(b)', '^x$'] })).toBeUndefined()
    expect(regexProblem({ file: ['a('] })).toBeUndefined()
  })
})
