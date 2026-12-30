import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { colorMatchingParts } from '../../../../src/actions/search/prompt/colorMatchingParts'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const FILEPATH = 'C:/src/Index.ts (a) [b] in'
const red = (text: string) => {
  return colors.red(text)
}

describe(colorMatchingParts.name, () => {
  const wasEnabled = colors.enabled
  beforeAll(() => {
    colors.enabled = true
  })
  afterAll(() => {
    colors.enabled = wasEnabled
  })

  it('should color every place a keyword matches, as the path writes it, ignoring case', () => {
    expect(colorMatchingParts(FILEPATH, ['A', 'ts'])).toBe(`C:/src/Index.${red('ts')} (${red('a')}) [b] in`)
  })

  it('should color the longest keyword where more match at a place', () => {
    expect(colorMatchingParts(FILEPATH, ['src', 'src/index'])).toBe(`C:/${red('src/Index')}.ts (a) [b] in`)
    expect(colorMatchingParts(FILEPATH, ['in', 'index'])).toBe(`C:/src/${red('Index')}.ts (a) [b] ${red('in')}`)
  })

  it('should take a keyword as it is written, not as a regex', () => {
    expect(colorMatchingParts(FILEPATH, ['.'])).toBe(`C:/src/Index${red('.')}ts (a) [b] in`)
    expect(colorMatchingParts(FILEPATH, ['[', '(', '\\'])).toBe(`C:/src/Index.ts ${red('(')}a) ${red('[')}b] in`)
  })

  it('should leave the path as it is without keywords, and skip an empty one', () => {
    expect(colorMatchingParts(FILEPATH, [])).toBe(FILEPATH)
    expect(colorMatchingParts(FILEPATH, [''])).toBe(FILEPATH)
    expect(colorMatchingParts(FILEPATH, ['', 'x'])).toBe(`C:/src/Inde${red('x')}.ts (a) [b] in`)
  })
})
