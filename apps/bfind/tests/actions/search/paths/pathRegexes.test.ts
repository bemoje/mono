import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { assertPathRegexes } from '../../../../src/actions/search/paths/pathRegexes'
import { pathRegexProblem } from '../../../../src/actions/search/paths/pathRegexes'
import { pathRegexesOf } from '../../../../src/actions/search/paths/pathRegexes'

describe(pathRegexesOf.name, () => {
  it('should give none without any', () => {
    expect(pathRegexesOf({})).toEqual({ wanted: [], ignored: [] })
  })

  it('should ignore one with an odd number of ! before it, and take \\! for a !', () => {
    expect(pathRegexesOf({ regex: ['a', '!(b)', '!!c', '\\!d'] })).toEqual({
      wanted: [/a/, /c/, new RegExp('\\!d')],
      ignored: [/(b)/],
    })
  })

  it('should ignore case when the options say so', () => {
    expect(pathRegexesOf({ regex: ['a'], caseInsensitive: true }).wanted).toEqual([/a/i])
  })
})

describe(pathRegexProblem.name, () => {
  it('should say what is wrong with one that is none, and nothing else', () => {
    expect(pathRegexProblem({ regex: ['ok', 'a('] })).toContain('SyntaxError: Invalid regular expression')
    expect(pathRegexProblem({ regex: ['ok'], contentRegex: ['a('] })).toBeUndefined()
  })
})

describe(assertPathRegexes.name, () => {
  it('should throw for one that is none', () => {
    expect(() => {
      return assertPathRegexes(['a', '!['])
    }).toThrow('Invalid regular expression')
    expect(() => {
      return assertPathRegexes(['a'])
    }).not.toThrow()
  })
})
