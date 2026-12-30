import path from 'node:path'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pdfGetPageTexts } from '../src/pdfGetPageTexts'
import { makePdf } from './helpers/makePdf'
import { useTempDir } from './helpers/useTempDir'

const { toDamagedPdf, toTextPdf } = makePdf
const temp = useTempDir()

describe(pdfGetPageTexts.name, () => {
  it('should resolve to the text of each page, in order', async () => {
    const filepath = temp.writePdf(toTextPdf(['one', 'two', 'three']))
    await expect(pdfGetPageTexts(filepath)).resolves.toEqual(['one', 'two', 'three'])
  })

  it('should resolve to the pages of the range of its options', async () => {
    const filepath = temp.writePdf(toTextPdf(['one', 'two', 'three', 'four']))
    await expect(pdfGetPageTexts(filepath, { begin: 2, end: 3 })).resolves.toEqual(['two', 'three'])
  })

  it('should reject as pdfIteratePageTexts does, not with empty texts', async () => {
    const damaged = temp.writePdf(toDamagedPdf())
    await expect(pdfGetPageTexts(damaged)).rejects.toThrow('The content of page 2 is damaged')
    await expect(pdfGetPageTexts(path.join(temp.dirpath, 'missing.pdf'))).rejects.toThrow('ENOENT')
    await expect(pdfGetPageTexts(damaged, { end: 4 })).rejects.toThrow(RangeError)
  })
})
