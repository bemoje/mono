import { mdParseCodeBlock } from '../src/mdParseCodeBlock'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(mdParseCodeBlock.name, () => {
  const codeOf = (markdown: string) => {
    return mdParseCodeBlock(markdown).code
  }
  const languageOf = (markdown: string) => {
    return mdParseCodeBlock(markdown).language
  }
  const expectNoCodeBlock = (markdown: string) => {
    expect(() => {
      return mdParseCodeBlock(markdown)
    }).toThrow('Could not parse the markdown code block.')
  }

  it('should pass the examples', () => {
    expect(() => {
      assert.deepStrictEqual(mdParseCodeBlock('Run:\n```sh\nls\n```'), { language: 'sh', code: 'ls' }, 'text')
      assert.deepStrictEqual(mdParseCodeBlock('~~~\na\n~~~'), { language: undefined, code: 'a' }, 'tildes')
    }).not.toThrow()
  })

  describe('block', () => {
    it('should parse the language and the code', () => {
      const markdown = "```javascript\nconsole.log('Hello, world!');\n```"
      expect(mdParseCodeBlock(markdown)).toEqual({ language: 'javascript', code: "console.log('Hello, world!');" })
    })

    it('should give undefined as the language when there is none', () => {
      const markdown = "```\nconsole.log('Hello, world!');\n```"
      expect(mdParseCodeBlock(markdown)).toEqual({ language: undefined, code: "console.log('Hello, world!');" })
    })

    it('should keep the lines of a code of several lines', () => {
      const markdown = "```javascript\nconsole.log('Hello, world!');\nconsole.log('Goodbye, world!');\n```"
      expect(codeOf(markdown)).toBe("console.log('Hello, world!');\nconsole.log('Goodbye, world!');")
    })

    it('should take the first of two code blocks, without the text between them', () => {
      const markdown = '```sh\nls\n```\ntext\n```ts\na()\n```'
      expect(mdParseCodeBlock(markdown)).toEqual({ language: 'sh', code: 'ls' })
    })

    it('should find a block with text before and after it', () => {
      expect(mdParseCodeBlock('# Run\n\n```sh\nls\n```\n\nDone.')).toEqual({ language: 'sh', code: 'ls' })
    })

    it('should give an empty code for an empty block, with and without a blank line', () => {
      expect(codeOf('```\n```')).toBe('')
      expect(codeOf('```\n\n```')).toBe('')
    })

    it('should run a block that is not closed to the end of the text', () => {
      expect(codeOf('```\na\nb\n\n')).toBe('a\nb')
      expect(mdParseCodeBlock('```ts')).toEqual({ language: 'ts', code: '' })
    })

    it('should read \\r\\n and \\r as line endings, and give the code with \\n', () => {
      for (const eol of ['\r\n', '\r']) {
        const markdown = ['```ts', 'a', 'b', '```', 'text'].join(eol)
        expect(mdParseCodeBlock(markdown)).toEqual({ language: 'ts', code: 'a\nb' })
      }
    })

    it('should find a block on the first line behind a byte order mark', () => {
      expect(mdParseCodeBlock('\uFEFF```ts\na\n```')).toEqual({ language: 'ts', code: 'a' })
    })

    it('should throw when there is no code block, and for an empty text', () => {
      expectNoCodeBlock("console.log('Hello, world!');")
      expectNoCodeBlock('')
    })

    it('should throw for backticks within a line, as for inline code on one line', () => {
      expectNoCodeBlock('```ls```')
      expectNoCodeBlock('``` a `b` c')
      expectNoCodeBlock('Run ```sh\nls')
    })
  })

  describe('language', () => {
    it('should take a language of any characters, as c++', () => {
      for (const language of ['c++', 'c#', 'objective-c', '{.ts}']) {
        expect(mdParseCodeBlock(`\`\`\`${language}\na\n\`\`\``)).toEqual({ language, code: 'a' })
      }
    })

    it('should take the first word behind the fence, as ts of ts title="x"', () => {
      expect(languageOf('```ts title="x"\n```')).toBe('ts')
      expect(languageOf('```ts\ttitle\n```')).toBe('ts')
    })

    it('should take a language that spaces stand before', () => {
      expect(languageOf('```  ts\n```')).toBe('ts')
      expect(languageOf('~~~\t ts\n~~~')).toBe('ts')
    })

    it('should take a backtick in the language of a tilde fence', () => {
      expect(languageOf('~~~a`b\n~~~')).toBe('a`b')
    })
  })

  describe('fence', () => {
    it('should read a fence of tildes, and one longer than three', () => {
      for (const fence of ['~~~', '~~~~~', '`````']) {
        expect(codeOf(`${fence}\na\n${fence}\ntext`)).toBe('a')
      }
    })

    it('should keep a shorter fence, a fence of the other character and a fence with words behind it in the code', () => {
      const code = '```\n~~~~\n````ts'
      expect(codeOf(`\`\`\`\`\n${code}\n\`\`\`\``)).toBe(code)
    })

    it('should end at a longer fence, and at one with spaces behind it', () => {
      expect(codeOf('```\na\n`````\ntext')).toBe('a')
      expect(codeOf('```\na\n``` \t\ntext')).toBe('a')
    })

    it('should end at a closing fence indented up to three spaces, not four', () => {
      expect(codeOf('```\na\n   ```\ntext')).toBe('a')
      expect(codeOf('```\na\n    ```\n```')).toBe('a\n    ```')
    })

    it('should read an opening fence indented up to three spaces, not four', () => {
      expect(codeOf('   ```\na\n```')).toBe('a')
      expectNoCodeBlock('    ```\na\n    ```')
    })

    it('should take away from each line of the code as much indentation as the opening fence has, not more', () => {
      expect(codeOf('  ```\n    a\n  b\n c\nd\n  ```')).toBe('  a\nb\nc\nd')
    })

    it('should keep a tab at the start of a line whole, also when the opening fence is indented', () => {
      expect(codeOf('```\n\ta\n```')).toBe('\ta')
      expect(codeOf('  ```\n\ta\n \tb\n  ```')).toBe('\ta\n\tb')
    })
  })

  describe('code', () => {
    it('should take away only the blank lines before and after the code', () => {
      expect(codeOf('```\n\n  \n\t\na\n\n  \n```')).toBe('a')
    })

    it('should keep the indentation of the first line and the spaces at the end of the last', () => {
      const markdown = "```javascript\n  console.log('Hello, world!');  \n```"
      expect(codeOf(markdown)).toBe("  console.log('Hello, world!');  ")
    })

    it('should keep the blank lines within the code', () => {
      expect(codeOf('```\na\n\n  \nb\n```')).toBe('a\n\n  \nb')
    })
  })
})
