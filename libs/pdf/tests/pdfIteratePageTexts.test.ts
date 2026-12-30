import type { PdfPageTextsOptions } from '../src/types/PdfPageTextsOptions'
import type * as Unpdf from 'unpdf'
import fs from 'node:fs'
import path from 'node:path'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { extractText } from 'unpdf'
import { getDocumentProxy } from 'unpdf'
import { pdfIteratePageTexts } from '../src/pdfIteratePageTexts'
import { encryptedPdfs } from './helpers/encryptedPdfs'
import { makePdf } from './helpers/makePdf'
import { useTempDir } from './helpers/useTempDir'

// unpdf as it is, watched: what it is asked for, and what it opens
vi.mock('unpdf', async (importOriginal) => {
  const unpdf = await importOriginal<typeof Unpdf>()
  return { ...unpdf, extractText: vi.fn(unpdf.extractText), getDocumentProxy: vi.fn(unpdf.getDocumentProxy) }
})

const { OWNER_ONLY_PDF, OWNER_PASSWORD, USER_PASSWORD, USER_PASSWORD_PDF } = encryptedPdfs
const {
  HELVETICA,
  pack,
  toDamagedContent,
  toDamagedPdf,
  toPackedStream,
  toPage,
  toPagesPdf,
  toPageTree,
  toPdf,
  toStream,
  toTextContent,
  toTextPdf,
} = makePdf
const temp = useTempDir()

describe(pdfIteratePageTexts.name, () => {
  describe('texts', () => {
    it('should yield the text of each page, in order', async () => {
      await expect(readTexts(toTextPdf(['one', 'two', 'three']))).resolves.toEqual(['one', 'two', 'three'])
    })

    it('should yield an empty string for a page with no text', async () => {
      const drawing = toPagesPdf([toStream('q Q'), []])
      const noContents = toOnePagePdf('')
      const nullContents = toOnePagePdf('/Contents 4 0 R', ['null'])
      const dictionaryContents = toOnePagePdf('/Contents 4 0 R', ['<</Type/Nothing>>'])
      const listContents = toOnePagePdf('/Contents 4 0 R', ['[5 0 R]', toStream('q Q')])
      const missingContents = toOnePagePdf('/Contents 99 0 R')
      const nullInList = toOnePagePdf('/Contents [4 0 R]', ['null'])
      await expect(readTexts(drawing)).resolves.toEqual(['', ''])
      for (const bytes of [
        noContents,
        nullContents,
        dictionaryContents,
        listContents,
        missingContents,
        nullInList,
      ]) {
        await expect(readTexts(bytes)).resolves.toEqual([''])
      }
    })

    it('should yield an empty string for a page with no text in a file with a password', async () => {
      await expect(readTexts(USER_PASSWORD_PDF, { password: USER_PASSWORD })).resolves.toEqual(['', 'to', ''])
      // its third page has a content, which pdf.js has to write unencrypted to be checked
      await expect(readTexts(OWNER_ONLY_PDF, { begin: 3 })).resolves.toEqual([''])
    })

    it('should yield an empty string for an empty content that is packed, cut off or has a wrong checksum', async () => {
      const packed = pack('q Q\n'.repeat(50))
      const hex = `${pack('q Q').toString('hex')}>`
      const contents = [
        toPackedStream(packed),
        toPackedStream(packed.subarray(0, -7)),
        toPackedStream(Buffer.concat([packed.subarray(0, -4), Buffer.alloc(4)])),
        toPackedStream(Buffer.alloc(0)),
        toStream(hex, '/Filter[/ASCIIHexDecode/FlateDecode]'),
      ]
      await expect(readTexts(toPagesPdf(contents))).resolves.toEqual(['', '', '', '', ''])
    })

    it('should yield an empty string for a content damaged in its first bytes, as for an empty one', async () => {
      const packed = pack(toTextContent('lost'))
      packed[0] = 0x55
      await expect(readTexts(toPagesPdf([toPackedStream(packed)]))).resolves.toEqual([''])
    })

    it('should read the text of a font that is not in the file', async () => {
      // Symbol is a font that pdf.js looks for a file of: its `abc` are Greek letters
      const fonts = { NoSuchFont: 'abc', Symbol: 'αβχ' }
      for (const [name, text] of Object.entries(fonts)) {
        const font = `<</Type/Font/Subtype/Type1/BaseFont/${name}>>`
        const bytes = toOnePagePdf('/Contents 4 0 R', [toStream(toTextContent('abc'))], font)
        await expect(readTexts(bytes)).resolves.toEqual([text])
      }
    })

    it('should yield the letters outside ASCII', async () => {
      await expect(readTexts(toTextPdf(['\xe6\xf8\xe5 \xc6\xd8\xc5']))).resolves.toEqual(['æøå ÆØÅ'])
    })

    it('should print nothing to the console for a file that pdf.js warns about', async () => {
      const methods = ['log', 'info', 'warn', 'error'] as const
      const spies = methods.map((method) => {
        return vi.spyOn(console, method)
      })
      const noFont = toPdf([
        '<</Type/Catalog/Pages 2 0 R>>',
        toPageTree([3]),
        toPage('/Contents 4 0 R/Resources<<>>'),
        toStream(toTextContent('hello')),
      ])
      await readTexts(noFont)
      await expect(readTexts(toDamagedPdf())).rejects.toThrow()
      for (const spy of spies) {
        expect(spy).not.toHaveBeenCalled()
        spy.mockRestore()
      }
    })
  })

  describe('damaged content', () => {
    it('should throw for a page whose compressed content is damaged, with the cause, and after the pages before it', async () => {
      const texts = pdfIteratePageTexts(temp.writePdf(toDamagedPdf()))
      await expect(texts.next()).resolves.toMatchObject({ value: 'one' })
      await expect(texts.next()).rejects.toMatchObject({
        message: 'The content of page 2 is damaged',
        cause: expect.any(Error),
      })
    })

    it('should throw for a page whose content has an encoding that does not exist', async () => {
      const bytes = toPagesPdf([toStream('abc', '/Filter/NoSuch')])
      await expect(readTexts(bytes)).rejects.toMatchObject({
        message: 'The content of page 1 is damaged',
        cause: new TypeError('There is no encoding NoSuch'),
      })
    })

    it('should check each part of a content in several streams', async () => {
      const whole = toPackedStream(pack('q Q'))
      const inThePage = toPagesPdf([[whole, toDamagedContent()]])
      // pdf.js packs the list with the font, and compresses them when they are long enough
      const widths = `${HELVETICA.slice(0, -2)}/FirstChar 0/Widths[${'500 '.repeat(100)}]>>`
      const list = ['[5 0 R 6 0 R]', whole, toDamagedContent()]
      const inAnObject = toOnePagePdf('/Contents 4 0 R', list)
      const inALongObject = toOnePagePdf('/Contents 4 0 R', list, widths)
      // a page with nothing but its content: pdf.js does not pack so little
      const inAnObjectAlone = toPdf([
        '<</Type/Catalog/Pages 2 0 R>>',
        toPageTree([3]),
        toPage('/Contents 4 0 R'),
        '[5 0 R]',
        toDamagedContent(),
      ])
      for (const bytes of [inThePage, inAnObject, inALongObject, inAnObjectAlone]) {
        await expect(readTexts(bytes)).rejects.toThrow('The content of page 1 is damaged')
      }
    })

    it('should throw for a page with no text that pdf.js cannot copy', async () => {
      const { getDocumentProxy: openWithUnpdf } = await vi.importActual<typeof Unpdf>('unpdf')
      vi.mocked(getDocumentProxy).mockImplementationOnce(async (source, options) => {
        const pdf = await openWithUnpdf(source, options)
        // what pdf.js gives when it fails, which its type does not say
        vi.spyOn(pdf, 'extractPages').mockResolvedValue(null as never)
        return pdf
      })
      await expect(readTexts(toPagesPdf([toStream('q Q')]))).rejects.toMatchObject({
        message: 'The content of page 1 is damaged',
        cause: new Error('pdf.js cannot copy the page'),
      })
    })
  })

  describe('character maps', () => {
    it('should throw, with its name, for a character map that only pdfjs-dist has, also beside text that can be read', async () => {
      const error = 'Page 1 needs pdfjs-dist installed, for 90ms-RKSJ-H'
      await expect(readTexts(toNamedCharacterMapPdf('/F 20 Tf <0041> Tj'))).rejects.toThrow(error)
      await expect(readTexts(toNamedCharacterMapPdf('/G 20 Tf (Latin) Tj /F 20 Tf <0041> Tj'))).rejects.toThrow(
        error
      )
    })

    it('should read the character maps from the directory of pdfjs-dist, when unpdf gives it', async () => {
      // binary character maps of one entry each: the code 0x0041 is the character 1, which is `日`
      writeCharacterMap('90ms-RKSJ-H', [0, 0x01, 1, 0, 0, 0x83, 0xff, 0x7f, 0x41, 1, 0, 0x41, 1])
      writeCharacterMap('Adobe-Japan1-UCS2', [0, 0x81, 1, 0, 1, 0x65, 0xe5])
      const { getDocumentProxy: openWithUnpdf } = await vi.importActual<typeof Unpdf>('unpdf')
      vi.mocked(getDocumentProxy).mockImplementationOnce((source, options) => {
        return openWithUnpdf(source, { ...options, cMapUrl: `${temp.dirpath}/` })
      })
      await expect(readTexts(toNamedCharacterMapPdf('/F 20 Tf <0041> Tj'))).resolves.toEqual(['日'])
    })
  })

  describe('range', () => {
    const bytes = toTextPdf(['one', 'two', 'three'])

    it('should yield the pages from begin to end, counted from 1, both included', async () => {
      await expect(readTexts(bytes, { begin: 1, end: 2 })).resolves.toEqual(['one', 'two'])
      await expect(readTexts(bytes, { begin: 2, end: 2 })).resolves.toEqual(['two'])
    })

    it('should yield from begin to the last page without an end', async () => {
      await expect(readTexts(bytes, { begin: 2 })).resolves.toEqual(['two', 'three'])
    })

    it('should yield from the first page to end without a begin', async () => {
      await expect(readTexts(bytes, { end: 2 })).resolves.toEqual(['one', 'two'])
    })

    it('should throw a RangeError for a begin or end that is below 1, past the last page or no whole number', async () => {
      for (const pageNumber of [0, -1, 4, 1.5, Number.NaN]) {
        const error = new RangeError(`There is no page ${pageNumber} in a PDF of 3 pages`)
        await expect(readTexts(bytes, { begin: pageNumber })).rejects.toStrictEqual(error)
        await expect(readTexts(bytes, { end: pageNumber })).rejects.toStrictEqual(error)
      }
    })

    it('should throw a RangeError for a begin after the end', async () => {
      const error = new RangeError('The first page, 3, is after the last, 2')
      await expect(readTexts(bytes, { begin: 3, end: 2 })).rejects.toStrictEqual(error)
    })
  })

  describe('reading', () => {
    it('should read a page only when it is asked for', async () => {
      const texts = pdfIteratePageTexts(temp.writePdf(toTextPdf(['one', 'two'])))
      vi.mocked(extractText).mockClear()
      await texts.next()
      expect(extractText).toHaveBeenCalledExactlyOnceWith(expect.anything(), { pages: [1] })
      await texts.return(undefined)
    })

    it('should close the file when the loop stops early, and after the last page', async () => {
      const filepath = temp.writePdf(toTextPdf(['one', 'two']))
      for await (const text of pdfIteratePageTexts(filepath)) {
        expect(text).toBe('one')
        await expect(isLastOpenedClosed()).resolves.toBe(false)
        break
      }
      await expect(isLastOpenedClosed()).resolves.toBe(true)
      await Array.fromAsync(pdfIteratePageTexts(filepath))
      await expect(isLastOpenedClosed()).resolves.toBe(true)
    })
  })

  describe('files', () => {
    it('should reject for a file that is missing', async () => {
      const texts = pdfIteratePageTexts(path.join(temp.dirpath, 'missing.pdf'))
      await expect(texts.next()).rejects.toMatchObject({ code: 'ENOENT' })
    })

    it('should reject for a file that is no PDF, empty or cut off', async () => {
      await expect(readTexts('this is no PDF')).rejects.toThrow('Invalid PDF structure')
      await expect(readTexts('')).rejects.toThrow('The PDF file is empty')
      await expect(readTexts(toTextPdf(['one']).subarray(0, 40))).rejects.toThrow('Invalid PDF structure')
    })

    it('should reject for a password that is not given', async () => {
      await expect(readTexts(USER_PASSWORD_PDF)).rejects.toThrow('No password given')
    })

    it('should reject for a password that is wrong', async () => {
      await expect(readTexts(USER_PASSWORD_PDF, { password: 'wrong' })).rejects.toThrow('Incorrect Password')
    })

    it('should read a file with a password when it is given', async () => {
      const texts = await readTexts(USER_PASSWORD_PDF, { password: USER_PASSWORD })
      expect(texts[1]).toBe('to')
    })

    it('should read a file with a password when its owner password is given', async () => {
      const texts = await readTexts(USER_PASSWORD_PDF, { password: OWNER_PASSWORD })
      expect(texts[1]).toBe('to')
    })

    it('should read a file that has only an owner password without one', async () => {
      await expect(readTexts(OWNER_ONLY_PDF)).resolves.toEqual(['one', 'two', ''])
    })
  })
})

function readTexts(bytes: Buffer | string, options?: PdfPageTextsOptions): Promise<string[]> {
  return Array.fromAsync(pdfIteratePageTexts(temp.writePdf(bytes), options))
}

/** A page with the font `F`, followed by the objects from number 4 that its entries refer to. */
function toOnePagePdf(entries: string, objects: readonly string[] = [], font = HELVETICA): Buffer {
  const fontId = 4 + objects.length
  const page = toPage(`${entries}/Resources<</Font<</F ${fontId} 0 R>>>>`)
  return toPdf(['<</Type/Catalog/Pages 2 0 R>>', toPageTree([3]), page, ...objects, font])
}

/** A page with the font `F`, which names its character map, as some Japanese files do, and `G` in Helvetica. */
function toNamedCharacterMapPdf(operators: string): Buffer {
  return toPdf([
    '<</Type/Catalog/Pages 2 0 R>>',
    toPageTree([3]),
    toPage('/Contents 4 0 R/Resources<</Font<</F 5 0 R/G 8 0 R>>>>'),
    toStream(`BT 50 100 Td ${operators} ET`),
    '<</Type/Font/Subtype/Type0/BaseFont/X/Encoding/90ms-RKSJ-H/DescendantFonts[6 0 R]>>',
    '<</Type/Font/Subtype/CIDFontType0/BaseFont/X/CIDSystemInfo<</Registry(Adobe)/Ordering(Japan1)/Supplement 2>>/FontDescriptor 7 0 R>>',
    '<</Type/FontDescriptor/FontName/X/Flags 4/FontBBox[0 0 1000 1000]/ItalicAngle 0/Ascent 800/Descent -200/CapHeight 700/StemV 80>>',
    HELVETICA,
  ])
}

function writeCharacterMap(name: string, bytes: number[]): void {
  fs.writeFileSync(path.join(temp.dirpath, `${name}.bcmap`), Buffer.from(bytes))
}

async function isLastOpenedClosed(): Promise<boolean> {
  const pdf = await vi.mocked(getDocumentProxy).mock.results.at(-1)!.value
  return pdf.loadingTask.destroyed
}
