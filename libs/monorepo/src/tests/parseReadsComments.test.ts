import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseReadsComments } from '../parseReadsComments'

describe(parseReadsComments.name, () => {
  it('should give the globs of every @reads line before the first line of code, in their order', () => {
    const code = [
      '// The template and the READMEs',
      '// @reads docs/readmeTemplate.md libs/*/README.md',
      '',
      '//@reads   **/package.json  !**/*.test.ts  ',
      "import { it } from 'vitest'",
      '// not an @read line',
    ].join('\r\n')
    expect(parseReadsComments(code, 'a.test.ts')).toEqual({
      globs: ['docs/readmeTemplate.md', 'libs/*/README.md', '**/package.json', '!**/*.test.ts'],
      problems: [],
    })
  })

  it('should give nothing for a file without such a line', () => {
    expect(parseReadsComments("import { it } from 'vitest'\n// @readsomething\n", 'a.test.ts')).toEqual({
      globs: [],
      problems: [],
    })
    expect(parseReadsComments('', 'a.test.ts')).toEqual({ globs: [], problems: [] })
  })

  it('should leave out an @reads line with no glob, with a problem, and go on', () => {
    expect(parseReadsComments('// @reads\n// @reads package.json\n', 'libs/a/src/a.test.ts')).toEqual({
      globs: ['package.json'],
      problems: [
        {
          file: 'libs/a/src/a.test.ts',
          key: 'line 1',
          message:
            'libs/a/src/a.test.ts: line 1: an @reads line names the globs of the files the test reads, and this one names none. It is left out.',
        },
      ],
    })
  })

  it('should take the globs of an @reads line after the first line of code, with a problem, so that the test is run again all the same', () => {
    expect(parseReadsComments("import { it } from 'vitest'\n\n// @reads package.json\n", 'a.test.ts')).toEqual({
      globs: ['package.json'],
      problems: [
        {
          file: 'a.test.ts',
          key: 'line 3',
          message:
            'a.test.ts: line 3: an @reads line comes before the first line of code, where it is seen, not after it. Its globs are taken all the same.',
        },
      ],
    })
  })
})
