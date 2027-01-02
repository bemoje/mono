import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { joinWords } from '../src/joinWords'
import { splitWords } from '../src/splitWords'

/** Lists every word of up to three characters, made of the characters that quotes depend on. */
function shortWords(): string[] {
  const characters = ['a', ' ', `'`, '"', '\\', '\n']
  let longest = ['']
  const words = [...longest]
  for (let length = 1; length <= 3; length++) {
    longest = longest.flatMap((word) => {
      return characters.map((character) => {
        return `${word}${character}`
      })
    })
    words.push(...longest)
  }
  return words
}

// no line can hold a word that needs quotes and has both kinds before
// whitespace
const hasNoLine = (word: string) => {
  return /\s|^["']/.test(word) && /'\s/.test(word) && /"\s/.test(word)
}

describe(joinWords.name, () => {
  it('should write words as a line, in quotes only where a word has whitespace, is empty or starts with a quote', () => {
    expect(joinWords(['-f', 'a b', '', `'x`, '"y', `don't`, 'c\\d', 'e\nf'])).toBe(
      `-f 'a b' '' ''x' '"y' don't c\\d 'e\nf'`
    )
    expect(joinWords([])).toBe('')
  })

  it('should take double quotes for a word that single quotes cannot hold', () => {
    expect(joinWords([`the dogs' bone`])).toBe(`"the dogs' bone"`)
    expect(joinWords([`say "hi" now`])).toBe(`'say "hi" now'`)
  })

  it('should give a line that splitWords cuts into the same words', () => {
    for (const word of shortWords()) {
      const words = [word, 'z', word]
      if (!hasNoLine(word)) {
        expect(splitWords(joinWords(words)), JSON.stringify(word)).toEqual(words)
      }
    }
  })

  it('should throw for a word that neither quote can hold, naming it', () => {
    const word = `a' b" c`
    expect(() => {
      return joinWords(['x', word])
    }).toThrow(`No line can hold this word, which has both ' and " before whitespace: ${word}`)
    for (const short of shortWords().filter(hasNoLine)) {
      expect(() => {
        return joinWords([short])
      }, JSON.stringify(short)).toThrow('No line can hold this word')
    }
  })
})
