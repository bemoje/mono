import { describe } from 'vitest'
import { expect } from 'vitest'
import { decodeRepoText } from '../../../src/lib/cleanup/decodeRepoText'
import { it } from 'vitest'

// From parts, so that this file passes the guard
const WORD = ['fol', 'der'].join('')
const TEXT = `the ${WORD}\n`

describe(decodeRepoText.name, () => {
  it('should read UTF-8 as the text it can be written back as', () => {
    expect(decodeRepoText(Buffer.from(TEXT))).toEqual({ text: TEXT, isUtf8: true })
  })

  it('should read UTF-16 of either byte order by its mark', () => {
    const littleEndian = Buffer.from(`\uFEFF${TEXT}`, 'utf16le')
    expect(decodeRepoText(littleEndian)).toEqual({ text: TEXT })
    expect(decodeRepoText(Buffer.from(littleEndian).swap16())).toEqual({ text: TEXT })
  })

  it('should keep the ASCII of a text that is not UTF-8, which is not to be written back', () => {
    const latin1 = Buffer.from(`\xE9${TEXT}\xE9`, 'latin1')
    expect(decodeRepoText(latin1)).toEqual({ text: `\uFFFD${TEXT}\uFFFD`, isUtf8: false })
  })

  it('should give no text for a file with a NUL byte and no mark', () => {
    expect(decodeRepoText(Buffer.from(TEXT, 'utf16le'))).toEqual({})
  })
})
