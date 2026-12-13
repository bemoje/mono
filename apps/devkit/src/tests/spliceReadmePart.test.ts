import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readmePartTags } from '../lib/spliceReadmePart'
import { spliceReadmePart } from '../lib/spliceReadmePart'

const [start, end] = readmePartTags('EXPORTS')

describe(readmePartTags.name, () => {
  it('should say in the start tag that the part is generated and overwritten', () => {
    expect(readmePartTags('TOC')).toEqual(['<!-- TOC_START generated, overwritten -->', '<!-- TOC_END -->'])
  })
})

describe(spliceReadmePart.name, () => {
  it('should put the content between the tags of a block, with an empty line around it, in place of what was there', () => {
    const readme = ['# lib', '', start, '', '- old', '', end, 'After.'].join('\n')
    expect(spliceReadmePart(readme, 'EXPORTS', '- one\n- two', 'README.md')).toBe(
      ['# lib', '', start, '', '- one', '- two', '', end, 'After.'].join('\n')
    )
  })

  it('should fill the tags of a block that stand in lines of their own with nothing between', () => {
    expect(spliceReadmePart(`${start}\n${end}\n`, 'EXPORTS', '- one', 'README.md')).toBe(
      `${start}\n\n- one\n\n${end}\n`
    )
  })

  it('should put the content of a part in a line between its tags in that line', () => {
    const [nameStart, nameEnd] = readmePartTags('REPO_NAME')
    const readme = `# ${nameStart}old${nameEnd} and more\n\nText\n`
    expect(spliceReadmePart(readme, 'REPO_NAME', 'mono', 'README.md')).toBe(
      `# ${nameStart}mono${nameEnd} and more\n\nText\n`
    )
    expect(spliceReadmePart(`${nameStart}${nameEnd}`, 'REPO_NAME', 'mono', 'README.md')).toBe(
      `${nameStart}mono${nameEnd}`
    )
  })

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

  it('should throw when the content has more than one line where the part is in a line', () => {
    expect(() => {
      return spliceReadmePart(`# ${start}${end}`, 'EXPORTS', 'a\nb', 'README.md')
    }).toThrow('are in one line of README.md')
  })
})
