import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readmePartTags } from '../../../src/lib/readme/readmePartTags'
import { spliceReadmePart } from '../../../src/lib/readme/spliceReadmePart'

const [start, end] = readmePartTags('EXPORTS')

describe(spliceReadmePart.name, () => {
  it('should change nothing outside the tags, and nothing at a second run', () => {
    const outside = '  # odd   spacing\r\n\n\n* a\t*b*  \n'
    const readme = `${outside}${start}\nold\n${end}${outside}`
    const once = spliceReadmePart(readme, 'EXPORTS', '- one', 'README.md')
    expect(once.startsWith(`${outside}${start}`)).toBe(true)
    expect(once.endsWith(`${end}${outside}`)).toBe(true)
    expect(spliceReadmePart(once, 'EXPORTS', '- one', 'README.md')).toBe(once)
  })

  it('should leave another part alone', () => {
    const [tocStart, tocEnd] = readmePartTags('TOC')
    const readme = `${tocStart}\n\nkeep\n\n${tocEnd}\n${start}\n${end}`
    expect(spliceReadmePart(readme, 'EXPORTS', '- one', 'README.md')).toContain(`${tocStart}\n\nkeep\n\n${tocEnd}`)
  })

  it('should throw naming the tag and the file when a tag is missing, and not put the content at the top', () => {
    expect(() => {
      return spliceReadmePart(`# lib\n${end}\n`, 'EXPORTS', '- one', 'libs/x/README.md')
    }).toThrow(`${start} is not in libs/x/README.md`)
    expect(() => {
      return spliceReadmePart(`# lib\n${start}\n`, 'EXPORTS', '- one', 'README.md')
    }).toThrow(`${end} is not in README.md, after ${start}`)
  })

  it('should throw when the end tag comes before the start tag', () => {
    expect(() => {
      return spliceReadmePart(`${end}\n${start}`, 'EXPORTS', '', 'README.md')
    }).toThrow(`${end} is not in README.md, after ${start}`)
  })
})
