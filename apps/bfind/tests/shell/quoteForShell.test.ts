import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { quoteForShell } from '../../src/shell/quoteForShell'
import { runInBash } from '../helpers/runInBash'

/** What a shell would run, expand or cut in pieces, were it not quoted. */
const HOSTILE = [
  '$(echo run)',
  '`echo run`',
  '$HOME',
  'a;echo run',
  'a|cat',
  'a&echo run',
  '> file',
  '!!',
  "it's!!",
  '!echo',
  "'",
  "''; echo run; ''",
  '"',
  '"; echo run; "',
  '\\',
  "\\'; echo run; '",
  'a b',
  '',
  '*',
  '~',
  '{a,b}',
  '#a',
  '(a)',
  '\u2019; echo run; \u2018',
  'a\nb',
  '\u001B[31m',
] as const

describe(quoteForShell.name, () => {
  // Bash is a real process, and the first of a file waits for the helper that ends its tree: seconds when busy
  describe('bash', { timeout: 30_000 }, () => {
    it('should leave a plain word as it is', () => {
      for (const word of ['-e', '.txt', '--content-regex=-x', 'C:/x-y_z@1%+=,.ts', '+docs']) {
        expect(quoteForShell(word, 'bash')).toBe(word)
      }
    })

    it('should end the quotes around a single quote', () => {
      expect(quoteForShell(`it's`, 'bash')).toBe(`'it'\\''s'`)
    })

    it('should give words that bash reads back the same, none run or expanded, also from its history', async () => {
      const line = HOSTILE.map((word) => {
        return quoteForShell(word, 'bash')
      }).join(' ')
      // As a line recalled: the history is expanded first, where !! is the last command
      const recalled = await runInBash(
        `set -o history -H; history -s 'echo run'
        line=$(history -p "$1"); eval "set -- $line"; printf '%s\\0' "$@" "$(history -p '!!')"`,
        [line],
        { HISTFILE: '' }
      )
      expect(recalled.split('\0').slice(0, -1)).toEqual([...HOSTILE, 'echo run'])
    })
  })

  describe('powershell', () => {
    it('should leave a plain word as it is', () => {
      for (const word of ['-e', '--no-absolute', '.txt', '../a', 'C:/x-y_z@1%+=.ts', '+docs', '/x/i']) {
        expect(quoteForShell(word, 'powershell')).toBe(word)
      }
    })

    it('should double each character that PowerShell takes for a single quote, also the curly ones', () => {
      expect(quoteForShell(`it's`, 'powershell')).toBe(`'it''s'`)
      for (const quote of ['\u2018', '\u2019', '\u201A', '\u201B']) {
        expect(quoteForShell(`a${quote}; b`, 'powershell')).toBe(`'a${quote}${quote}; b'`)
      }
    })

    it('should put a word in single quotes, where PowerShell expands nothing', () => {
      for (const word of HOSTILE) {
        const quoted = quoteForShell(word, 'powershell')
        expect(quoted).toMatch(/^'.*'$/s)
        // Each quote within is one of a pair, which ends nothing
        expect(quoted.slice(1, -1).replaceAll(/(['\u2018-\u201B])\1/g, '')).not.toMatch(/['\u2018-\u201B]/)
      }
    })

    it('should quote a word that PowerShell would splat, cut in two, make a list of or read as a number', () => {
      for (const word of [
        '@a',
        '-t:x',
        '--content-regex=a.b',
        '-',
        '--',
        'a,b',
        '1.50',
        '.5',
        '+5',
        '1kb',
        '%a',
      ]) {
        expect(quoteForShell(word, 'powershell')).toBe(`'${word}'`)
      }
    })
  })
})
