import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { splitWords } from '../src/splitWords'

describe(splitWords.name, () => {
  it('should split on any whitespace, however much', () => {
    expect(splitWords('  a  b\tc\nd\r\n e ')).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('should give no word for nothing or only whitespace', () => {
    expect(splitWords('')).toEqual([])
    expect(splitWords(' \n\t')).toEqual([])
  })

  it('should take a word in quotes to the next same quote before whitespace or the end, without the quotes', () => {
    expect(splitWords(`'a b' "c\td" x`)).toEqual(['a b', 'c\td', 'x'])
    expect(splitWords(`'say "hi" now' "it's here"`)).toEqual(['say "hi" now', "it's here"])
    expect(splitWords(`'line\nbreak'`)).toEqual(['line\nbreak'])
  })

  it('should keep a quote that does not start a word, and one in quotes that whitespace does not follow', () => {
    expect(splitWords(`/don't/ a"b" x'`)).toEqual([`/don't/`, 'a"b"', `x'`])
    expect(splitWords(`'it's here' "a"b c"`)).toEqual([`it's here`, 'a"b c'])
  })

  it('should keep every backslash as it is', () => {
    expect(splitWords(String.raw`\b \\n 'a\ b\' "c\"`)).toEqual([
      String.raw`\b`,
      String.raw`\\n`,
      'a\\ b\\',
      'c\\',
    ])
  })

  it('should give an empty word for empty quotes', () => {
    expect(splitWords(`'' a ""`)).toEqual(['', 'a', ''])
  })

  it('should throw for a word whose quote nothing closes, naming it', () => {
    expect(() => {
      return splitWords(`a 'b c`)
    }).toThrow(`The quote that starts 'b is not closed.`)
    expect(() => {
      return splitWords(`"x"y`)
    }).toThrow(`The quote that starts "x"y is not closed.`)
    expect(() => {
      return splitWords(`'`)
    }).toThrow(`The quote that starts ' is not closed.`)
  })

  // a shell gives the same words when these two presets are typed with these
  // quotes
  it('should cut the --text preset with a regex in quotes into the words the terminal gives', () => {
    const regex = String.raw`/(\s+\*+|\s*[/][/])\s+[^\n]*\b([/a-z0-9-]+[.])[a-z]{2,4}\b/i`
    expect(splitWords(`--text '${regex}'`)).toEqual(['--text', regex])
  })

  it('should cut the preset of --basename with a glob in quotes into the words the terminal gives', () => {
    expect(splitWords(`--basename '!*.{test,spec}.ts'`)).toEqual(['--basename', '!*.{test,spec}.ts'])
  })
})
