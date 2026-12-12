import { contentTermsOf } from '../actions/search/content/contentTerms'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { regexProblem } from '../actions/search/content/contentTerms'

describe(contentTermsOf.name, () => {
  it('should give a regex as it is written, ignoring case, with ^ and $ as the ends of a line', () => {
    expect(contentTermsOf({ file: ['^a.b$', 'x(y|z)', 'c\\('] })).toEqual([
      { regex: /^a.b$/im },
      { regex: /x(y|z)/im },
      { regex: /c\(/im },
    ])
  })

  it('should give a regex that is plain text its alternatives too, without those that are empty', () => {
    expect(contentTermsOf({ file: ['Foo', 'class|abstract|', 'a-b/c#d'] })).toEqual([
      { regex: /Foo/im, alternatives: ['Foo'] },
      { regex: /class|abstract/im, alternatives: ['class', 'abstract'] },
      { regex: /a-b\/c#d/im, alternatives: ['a-b/c#d'] },
    ])
  })

  it('should leave out plain text that has no alternative', () => {
    expect(contentTermsOf({ file: ['|', '', 'a'] })).toEqual([{ regex: /a/im, alternatives: ['a'] }])
  })

  it('should match the case too when the options say so', () => {
    expect(contentTermsOf({ file: ['Foo', '^a'], caseSensitive: true })).toEqual([
      { regex: /Foo/m, alternatives: ['Foo'] },
      { regex: /^a/m },
    ])
    expect(contentTermsOf({ file: ['Foo'], caseSensitive: false })).toEqual([
      { regex: /Foo/im, alternatives: ['Foo'] },
    ])
  })

  it('should give no terms without options of the content', () => {
    expect(contentTermsOf({ path: ['a'], caseSensitive: true })).toEqual([])
  })

  it('should throw for a regex that is none', () => {
    expect(() => {
      return contentTermsOf({ file: ['a('] })
    }).toThrow(SyntaxError)
  })
})

describe(regexProblem.name, () => {
  it('should say what is wrong with the first regex that is none', () => {
    expect(regexProblem({ file: ['ok', 'a(', '['] })).toBe(
      'SyntaxError: Invalid regular expression: /a(/im: Unterminated group'
    )
    expect(regexProblem({ file: ['a('], caseSensitive: true })).toBe(
      'SyntaxError: Invalid regular expression: /a(/m: Unterminated group'
    )
  })

  it('should say nothing when every regex is one, or there is none', () => {
    expect(regexProblem({ file: ['a(b)', '^x$', '|'] })).toBeUndefined()
    expect(regexProblem({ path: ['a('] })).toBeUndefined()
  })
})
