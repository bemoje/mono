import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseReadsComments } from './parseReadsComments'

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
    expect(parseReadsComments(code)).toEqual([
      'docs/readmeTemplate.md',
      'libs/*/README.md',
      '**/package.json',
      '!**/*.test.ts',
    ])
  })

  it('should give nothing for a file without such a line', () => {
    expect(parseReadsComments("import { it } from 'vitest'\n// @readsomething\n")).toEqual([])
    expect(parseReadsComments('')).toEqual([])
  })

  it('should refuse an @reads line with no glob, and one after the first line of code', () => {
    expect(() => parseReadsComments('// @reads\n')).toThrow(
      'line 1: an @reads line names the globs of the files the test reads'
    )
    expect(() => parseReadsComments("import { it } from 'vitest'\n\n// @reads package.json\n")).toThrow(
      'line 3: an @reads line comes before the first line of code, not after it'
    )
  })
})
