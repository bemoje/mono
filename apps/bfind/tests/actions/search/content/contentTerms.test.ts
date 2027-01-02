import { contentTermsOf } from '../../../../src/actions/search/content/contentTerms'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { placedTermOf } from '../../../../src/actions/search/content/contentTerms'
import { it } from 'vitest'
import { termForGitBash } from '../../../../src/actions/search/content/contentTerms'
import { regexProblem } from '../../../../src/actions/search/content/contentTerms'

describe(contentTermsOf.name, () => {
  it('should give a plain regex as it is written, matching the case, with ^ and $ as the ends of a line', () => {
    expect(contentTermsOf({ contentRegex: ['^a.b$', 'x(y|z)', 'c\\('] })).toEqual([
      { regex: /^a.b$/m },
      { regex: /x(y|z)/m },
      { regex: /c\(/m },
    ])
  })

  it('should give a regex written as in JavaScript with its flags, and m', () => {
    expect(contentTermsOf({ contentRegex: ['/^export class/i', '/a.b/su', '/a/m', '/x/'] })).toEqual([
      { regex: /^export class/im },
      { regex: /a.b/msu },
      { regex: /a/m, alternatives: ['a'] },
      { regex: /x/m, alternatives: ['x'] },
    ])
  })

  it('should take a regex written as in JavaScript after a backslash too, which Git Bash leaves as it is', () => {
    expect(contentTermsOf({ contentRegex: ['\\/^export\\sclass/i', '\\/x/'] })).toEqual([
      { regex: /^export\sclass/im },
      { regex: /x/m, alternatives: ['x'] },
    ])
    // Not after two backslashes, nor without a slash at its end
    expect(contentTermsOf({ contentRegex: ['\\\\/x/i', '\\/x'] })).toEqual([
      { regex: /\\\/x\/i/m },
      { regex: /\/x/m },
    ])
  })

  it('should leave out the flags g and y, which make a regex go on from where it last matched', () => {
    expect(contentTermsOf({ contentRegex: ['/a./gyi'] })).toEqual([{ regex: /a./im }])
  })

  it('should take it as a plain regex when there is nothing between the slashes, or no slash at its end', () => {
    expect(contentTermsOf({ contentRegex: ['//', '/a', 'a/'] })).toEqual([
      { regex: /\/\//m, alternatives: ['//'] },
      { regex: /\/a/m, alternatives: ['/a'] },
      { regex: /a\//m, alternatives: ['a/'] },
    ])
  })

  it('should give a regex that is plain text its alternatives too, without those that are empty', () => {
    expect(contentTermsOf({ contentRegex: ['Foo', 'class|abstract|', '/a|B/i'] })).toEqual([
      { regex: /Foo/m, alternatives: ['Foo'] },
      { regex: /class|abstract/m, alternatives: ['class', 'abstract'] },
      { regex: /a|B/im, alternatives: ['a', 'B'] },
    ])
  })

  it('should leave out plain text that has no alternative', () => {
    expect(contentTermsOf({ contentRegex: ['|', '', '/|/i', 'a'] })).toEqual([
      { regex: /a/m, alternatives: ['a'] },
    ])
  })

  it('should give no terms without options of the content', () => {
    expect(contentTermsOf({ anywhereGlobs: ['a'] })).toEqual([])
  })

  it('should throw for a regex that is none, and for flags that are none', () => {
    expect(() => {
      return contentTermsOf({ contentRegex: ['a('] })
    }).toThrow(SyntaxError)
    expect(() => {
      return contentTermsOf({ contentRegex: ['/a/q'] })
    }).toThrow(SyntaxError)
  })

  it('should negate a plain term that starts with !', () => {
    expect(contentTermsOf({ contentRegex: ['!foo', '!a(b)'] })).toEqual([
      { regex: /foo/m, alternatives: ['foo'], isNegated: true },
      { regex: /a(b)/m, isNegated: true },
    ])
  })

  it('should negate a /regex/flags term that starts with !, also after a backslash, and one with alternatives', () => {
    expect(contentTermsOf({ contentRegex: ['!/a.b/i', '!\\/x\\s/', '!c|d', '!/e|F/i'] })).toEqual([
      { regex: /a.b/im, isNegated: true },
      { regex: /x\s/m, isNegated: true },
      { regex: /c|d/m, alternatives: ['c', 'd'], isNegated: true },
      { regex: /e|F/im, alternatives: ['e', 'F'], isNegated: true },
    ])
  })

  it('should negate for an odd number of ! only', () => {
    expect(contentTermsOf({ contentRegex: ['!!a', '!!!b', '!!!!c', 'd!'] })).toEqual([
      { regex: /a/m, alternatives: ['a'] },
      { regex: /b/m, alternatives: ['b'], isNegated: true },
      { regex: /c/m, alternatives: ['c'] },
      { regex: /d!/m, alternatives: ['d!'] },
    ])
  })

  it('should take \\!== for the text !==, not negated', () => {
    const [term, negated] = contentTermsOf({ contentRegex: ['\\!==', '!\\!=='] })
    expect(term.isNegated).toBeUndefined()
    expect(term.regex.test('a !== b')).toBe(true)
    expect(term.regex.test('a == b')).toBe(false)
    expect(negated).toMatchObject({ isNegated: true, regex: term.regex })
  })

  it('should leave out a negated term without an alternative', () => {
    expect(contentTermsOf({ contentRegex: ['!', '!|', '!/|/i', '!!'] })).toEqual([])
  })
})

describe(termForGitBash.name, () => {
  it('should write a backslash before each slash that has none, but the one before the flags', () => {
    expect(
      ['/a/i', '\\/a/', '!/a/b/i', '/a/B', '^a/b\\/c', '!!/a', 'a'].map((written) => {
        return termForGitBash(written)
      })
    ).toEqual(['\\/a/i', '\\/a/', '!\\/a\\/b/i', '\\/a\\/B', '^a\\/b\\/c', '!!\\/a', 'a'])
  })

  it('should start a regex with an empty group where Git Bash would read a path after a =, " or :', () => {
    expect(
      ['/a=/i', '!/(a=)/i', '/a="/', '\\d:.\\d', '/[^"]="/i', '/(?:a)=/', 'a=b'].map((written) => {
        return termForGitBash(written)
      })
    ).toEqual(['\\/(?:)a=/i', '!\\/(?:)(a=)/i', '\\/(?:)a="/', '(?:)\\d:.\\d', '\\/[^"]="/i', '\\/(?:a)=/', 'a=b'])
  })

  it('should give the same regex, also with two slashes alone and an alternative of nothing', () => {
    for (const written of [
      '/a/i',
      '/a/b/',
      '/a/B',
      '//',
      '//i',
      '/a|',
      '|/a|/b',
      '[/]',
      '/|/i',
      '/a=/i',
      '/=|b/',
    ]) {
      const [term] = contentTermsOf({ contentRegex: [written] })
      const [same] = contentTermsOf({ contentRegex: [termForGitBash(written)] })
      expect(same?.regex.flags, written).toBe(term?.regex.flags)
      // A slash is written three ways, and an empty group matches nothing
      expect(same?.regex.source.replace('(?:)', '').replaceAll(/\[\\?\/\]/g, '\\/'), written).toBe(
        term?.regex.source.replaceAll(/\[\\?\/\]/g, '\\/')
      )
    }
  })
})

describe(placedTermOf.name, () => {
  /** The patterns of the terms that are placed. */
  function placedOf(text: string[], lineNumbers?: boolean): string[] {
    return contentTermsOf({ contentRegex: text, lineNumbers })
      .filter(({ isPlaced }) => {
        return isPlaced
      })
      .map(({ regex }) => {
        return regex.source
      })
  }

  it('should be, when line numbers are asked for, the first term that is not negated', () => {
    expect(placedOf(['!foo', '|', 'bar', 'baz'], true)).toEqual(['bar'])
    expect(placedOf(['foo', 'foo'], true)).toEqual(['foo'])
    expect(placedTermOf(contentTermsOf({ contentRegex: ['foo'], lineNumbers: true }))?.regex.source).toBe('foo')
  })

  it('should be none without line numbers, and with no term that a file has', () => {
    expect(placedTermOf(contentTermsOf({ contentRegex: ['foo'] }))).toBeUndefined()
    expect(placedTermOf(contentTermsOf({ contentRegex: ['foo'], lineNumbers: false }))).toBeUndefined()
    expect(placedTermOf(contentTermsOf({ contentRegex: ['!foo', '|'], lineNumbers: true }))).toBeUndefined()
  })
})

describe(regexProblem.name, () => {
  it('should say what is wrong with the first regex that is none', () => {
    expect(regexProblem({ contentRegex: ['ok', 'a(', '['] })).toBe(
      'SyntaxError: Invalid regular expression: /a(/m: Unterminated group'
    )
    expect(regexProblem({ contentRegex: ['/a/q'] })).toBe(
      "SyntaxError: Invalid flags supplied to RegExp constructor 'qm'"
    )
  })

  it('should say nothing when every regex is one, or there is none', () => {
    expect(regexProblem({ contentRegex: ['a(b)', '^x$', '|', '/a/i'] })).toBeUndefined()
    expect(regexProblem({ anywhereGlobs: ['a('] })).toBeUndefined()
  })
})
