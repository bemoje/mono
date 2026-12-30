import { mdParseCodeBlock } from '../src/mdParseCodeBlock'
import { mdWrapCodeBlock } from '../src/mdWrapCodeBlock'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(mdWrapCodeBlock.name, () => {
  it('should pass the examples', () => {
    expect(() => {
      assert.strictEqual(mdWrapCodeBlock('const a = 1', 'ts'), '```ts\nconst a = 1\n```', 'language')
      assert.strictEqual(mdWrapCodeBlock('```sh\nls\n```', 'md'), '````md\n```sh\nls\n```\n````', 'nested')
    }).not.toThrow()
  })

  describe('wrapping', () => {
    const code = 'console.log("Hello, World!");'

    it('should wrap code in a fenced block', () => {
      expect(mdWrapCodeBlock(code)).toBe('```\nconsole.log("Hello, World!");\n```')
    })

    it('should write the language behind the opening fence', () => {
      expect(mdWrapCodeBlock(code, 'javascript')).toBe('```javascript\nconsole.log("Hello, World!");\n```')
    })

    it('should write no language for an empty one', () => {
      expect(mdWrapCodeBlock(code, '')).toBe('```\nconsole.log("Hello, World!");\n```')
    })

    it('should wrap an empty code as one empty line', () => {
      expect(mdWrapCodeBlock('')).toBe('```\n\n```')
    })

    it('should take away the blank lines before and after the code, and those of spaces only', () => {
      expect(mdWrapCodeBlock('\n  \n\t\na\n\n  \n')).toBe('```\na\n```')
      expect(mdWrapCodeBlock('  \n\n\t')).toBe('```\n\n```')
    })

    it('should keep the indentation of the first line and the spaces at the end of the last', () => {
      expect(mdWrapCodeBlock('   a()\nb()   ')).toBe('```\n   a()\nb()   \n```')
    })

    it('should write \\r\\n and \\r in the code as \\n', () => {
      expect(mdWrapCodeBlock('a\r\nb\rc')).toBe('```\na\nb\nc\n```')
    })
  })

  describe('fence', () => {
    it('should use a longer fence than a fence of backticks that the code holds, also an indented one', () => {
      expect(mdWrapCodeBlock('```\na\n```')).toBe('````\n```\na\n```\n````')
      expect(mdWrapCodeBlock('a\n   ```ts')).toBe('````\na\n   ```ts\n````')
    })

    it('should use a longer fence than the longest of several that the code holds', () => {
      expect(mdWrapCodeBlock('`````\n```')).toBe('``````\n`````\n```\n``````')
    })

    it('should keep three backticks for backticks within a line, tildes, or a fence indented four spaces', () => {
      for (const code of ['a ```` b', '~~~~\na\n~~~~', 'a\n    ````']) {
        expect(mdWrapCodeBlock(code)).toBe(`\`\`\`\n${code}\n\`\`\``)
      }
    })

    it('should use tildes for a language that holds a backtick, longer than a tilde fence that the code holds', () => {
      expect(mdWrapCodeBlock('```', 'a`b')).toBe('~~~a`b\n```\n~~~')
      expect(mdWrapCodeBlock('~~~', 'a`b')).toBe('~~~~a`b\n~~~\n~~~~')
    })

    it('should put a space before a language that starts with a tilde and holds a backtick', () => {
      expect(mdWrapCodeBlock('a', '~`')).toBe('~~~ ~`\na\n~~~')
    })

    it('should throw for a language with a line break, \\n or \\r', () => {
      for (const language of ['ts\njs', 'ts\r']) {
        expect(() => {
          return mdWrapCodeBlock('a', language)
        }).toThrow('The language of a code block cannot have a line break.')
      }
    })
  })

  describe('round trip with mdParseCodeBlock', () => {
    const roundTrip = (code: string, language?: string) => {
      return mdParseCodeBlock(mdWrapCodeBlock(code, language))
    }

    it('should give back the code and the language', () => {
      const code = '  if (a) {\n\n    b()\n  }  '
      expect(roundTrip(code, 'ts')).toEqual({ language: 'ts', code })
    })

    it('should give back a code that holds a code block', () => {
      for (const code of ['```sh\nls\n```', '   `````\n```', '~~~\na\n~~~']) {
        expect(roundTrip(code, 'md')).toEqual({ language: 'md', code })
      }
    })

    it('should give back an empty code, and no language as undefined', () => {
      expect(roundTrip('')).toEqual({ language: undefined, code: '' })
    })

    it('should give back only the first word of a language of several words', () => {
      expect(roundTrip('a', 'ts title="x"').language).toBe('ts')
    })

    it('should give back a language that holds a backtick', () => {
      for (const language of ['a`b', '`', '~`']) {
        expect(roundTrip('~~~\na', language)).toEqual({ language, code: '~~~\na' })
      }
    })
  })
})
