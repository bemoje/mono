import { contentTermsOf } from '../../../../src/actions/search/content/contentTerms'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { regexProblem } from '../../../../src/actions/search/content/contentTerms'

describe(contentTermsOf.name, () => {
  it('should give a plain regex as it is written, matching the case, with ^ and $ as the ends of a line', () => {
    expect(contentTermsOf({ text: ['^a.b$', 'x(y|z)', 'c\\('] })).toEqual([
      { regex: /^a.b$/m },
      { regex: /x(y|z)/m },
      { regex: /c\(/m },
    ])
  })

  it('should give a regex written as in JavaScript with its flags, and m', () => {
    expect(contentTermsOf({ text: ['/^export class/i', '/a.b/su', '/a/m', '/x/'] })).toEqual([
      { regex: /^export class/im },
      { regex: /a.b/msu },
      { regex: /a/m, alternatives: ['a'] },
      { regex: /x/m, alternatives: ['x'] },
    ])
  })

  it('should take a regex written as in JavaScript after a backslash too, which Git Bash leaves as it is', () => {
    expect(contentTermsOf({ text: ['\\/^export\\sclass/i', '\\/x/'] })).toEqual([
      { regex: /^export\sclass/im },
      { regex: /x/m, alternatives: ['x'] },
    ])
    // Not after two backslashes, nor without a slash at its end
    expect(contentTermsOf({ text: ['\\\\/x/i', '\\/x'] })).toEqual([{ regex: /\\\/x\/i/m }, { regex: /\/x/m }])
  })

  it('should leave out the flags g and y, which make a regex go on from where it last matched', () => {
    expect(contentTermsOf({ text: ['/a./gyi'] })).toEqual([{ regex: /a./im }])
  })

  it('should take it as a plain regex when there is nothing between the slashes, or no slash at its end', () => {
    expect(contentTermsOf({ text: ['//', '/a', 'a/'] })).toEqual([
      { regex: /\/\//m, alternatives: ['//'] },
      { regex: /\/a/m, alternatives: ['/a'] },
      { regex: /a\//m, alternatives: ['a/'] },
    ])
  })

  it('should give a regex that is plain text its alternatives too, without those that are empty', () => {
    expect(contentTermsOf({ text: ['Foo', 'class|abstract|', '/a|B/i'] })).toEqual([
      { regex: /Foo/m, alternatives: ['Foo'] },
      { regex: /class|abstract/m, alternatives: ['class', 'abstract'] },
      { regex: /a|B/im, alternatives: ['a', 'B'] },
    ])
  })

  it('should leave out plain text that has no alternative', () => {
    expect(contentTermsOf({ text: ['|', '', '/|/i', 'a'] })).toEqual([{ regex: /a/m, alternatives: ['a'] }])
  })

  it('should give no terms without options of the content', () => {
    expect(contentTermsOf({ filepath: ['a'] })).toEqual([])
  })

  it('should throw for a regex that is none, and for flags that are none', () => {
    expect(() => {
      return contentTermsOf({ text: ['a('] })
    }).toThrow(SyntaxError)
    expect(() => {
      return contentTermsOf({ text: ['/a/q'] })
    }).toThrow(SyntaxError)
  })

  it.todo('should negate a plain term that starts with !')
  it.todo(
    'should negate a /regex/flags term that starts with !, also after a backslash, and one with alternatives'
  )
  it.todo('should negate for an odd number of ! only')
  it.todo('should take \\!== for the text !==, not negated')
  it.todo('should leave out a negated term without an alternative')
})

describe(regexProblem.name, () => {
  it('should say what is wrong with the first regex that is none', () => {
    expect(regexProblem({ text: ['ok', 'a(', '['] })).toBe(
      'SyntaxError: Invalid regular expression: /a(/m: Unterminated group'
    )
    expect(regexProblem({ text: ['/a/q'] })).toBe("SyntaxError: Invalid flags supplied to RegExp constructor 'qm'")
  })

  it('should say nothing when every regex is one, or there is none', () => {
    expect(regexProblem({ text: ['a(b)', '^x$', '|', '/a/i'] })).toBeUndefined()
    expect(regexProblem({ filepath: ['a('] })).toBeUndefined()
  })
})
