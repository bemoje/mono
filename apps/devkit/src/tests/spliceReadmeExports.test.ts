import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { spliceReadmeExports } from '../lib/spliceReadmeExports'

describe(spliceReadmeExports.name, () => {
  it('should put the exports between the markers, in place of what was there', () => {
    const readme = ['# lib', '', '<!-- EXPORTS_START -->', '', '- old', '', '<!-- EXPORTS_END -->', 'After.'].join(
      '\n'
    )
    expect(spliceReadmeExports(readme, ['- one', '- two'], 'README.md')).toBe(
      ['# lib', '', '<!-- EXPORTS_START -->', '', '- one', '- two', '', '<!-- EXPORTS_END -->', 'After.'].join(
        '\n'
      )
    )
  })

  it('should throw when a marker is missing, and not put the exports at the top', () => {
    expect(() => {
      return spliceReadmeExports('# lib\n<!-- EXPORTS_END -->\n', ['- one'], 'libs/x/README.md')
    }).toThrow('<!-- EXPORTS_START --> and <!-- EXPORTS_END -->, in that order, are not both in libs/x/README.md')
    expect(() => {
      return spliceReadmeExports('# lib\n<!-- EXPORTS_START -->\n', ['- one'], 'README.md')
    }).toThrow()
    expect(() => {
      return spliceReadmeExports('<!-- EXPORTS_END -->\n<!-- EXPORTS_START -->', [], 'README.md')
    }).toThrow()
  })
})
