import type * as Unpdf from 'unpdf'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { getDocumentProxy } from 'unpdf'
import { pdfGetPageTexts } from '../src/pdfGetPageTexts'
import { pdfSplitPages } from '../src/pdfSplitPages'
import { encryptedPdfs } from './helpers/encryptedPdfs'
import { makePdf } from './helpers/makePdf'
import { useTempDir } from './helpers/useTempDir'

// unpdf as it is, watched: a test changes what it opens
vi.mock('unpdf', async (importOriginal) => {
  const unpdf = await importOriginal<typeof Unpdf>()
  return { ...unpdf, getDocumentProxy: vi.fn(unpdf.getDocumentProxy) }
})

const { OWNER_ONLY_PDF, USER_PASSWORD, USER_PASSWORD_PDF } = encryptedPdfs
const { HELVETICA, toPage, toPageTree, toPdf, toStream, toTextContent, toTextPdf } = makePdf
const temp = useTempDir()

describe(pdfSplitPages.name, () => {
  describe('files', () => {
    it('should write a file for each page, with the text of that page', async () => {
      const paths = await split(toTextPdf(['one', 'two', 'three']), 'texts')
      await expect(
        Promise.all(
          paths.map((filepath) => {
            return pdfGetPageTexts(filepath)
          })
        )
      ).resolves.toEqual([['one'], ['two'], ['three']])
    })

    it('should give the paths in the order of the pages', async () => {
      const outputDirpath = path.join(temp.dirpath, 'order')
      await expect(split(toTextPdf(['one', 'two', 'three']), 'order')).resolves.toEqual(
        ['1.pdf', '2.pdf', '3.pdf'].map((name) => {
          return path.join(outputDirpath, name)
        })
      )
    })

    it('should name the files from 1, with zeros in front to the length of the last number', async () => {
      const paths = await split(
        toTextPdf(
          Array.from({ length: 10 }, () => {
            return 'page'
          })
        ),
        'zeros'
      )
      const names = paths.map((filepath) => {
        return path.basename(filepath)
      })
      expect(names).toEqual(
        ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].map((name) => {
          return `${name}.pdf`
        })
      )
      expect(fs.readdirSync(path.join(temp.dirpath, 'zeros')).sort()).toEqual(names)
    })

    it('should make the output directory, also a nested one', async () => {
      const paths = await split(toTextPdf(['one']), 'nested/in/directories')
      expect(
        paths.every((filepath) => {
          return fs.existsSync(filepath)
        })
      ).toBe(true)
    })

    it('should replace files of the same name and keep the others', async () => {
      const outputDirpath = path.join(temp.dirpath, 'replace')
      fs.mkdirSync(outputDirpath)
      fs.writeFileSync(path.join(outputDirpath, '1.pdf'), 'old')
      fs.writeFileSync(path.join(outputDirpath, 'other.txt'), 'kept')
      const [first] = await split(toTextPdf(['new']), 'replace')
      await expect(pdfGetPageTexts(first!)).resolves.toEqual(['new'])
      expect(fs.readFileSync(path.join(outputDirpath, 'other.txt'), 'utf8')).toBe('kept')
    })
  })

  describe('what a file of a page holds', () => {
    it('should keep the form fields of a page and its links to the web', async () => {
      const bytes = toPdf([
        '<</Type/Catalog/Pages 2 0 R/AcroForm<</Fields[4 0 R]>>>>',
        toPageTree([3]),
        toPage('/Annots[4 0 R 5 0 R]'),
        '<</Type/Annot/Subtype/Widget/Rect[10 10 100 40]/FT/Tx/T(name)/V(Jane)/P 3 0 R>>',
        '<</Type/Annot/Subtype/Link/Rect[10 50 100 80]/A<</S/URI/URI(https://example.com/)>>>>',
      ])
      const [filepath] = await split(bytes, 'fields')
      const annotations = await readAnnotations(filepath!)
      expect(annotations).toHaveLength(2)
      expect(annotations).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ subtype: 'Widget', fieldName: 'name', fieldValue: 'Jane' }),
          expect.objectContaining({ subtype: 'Link', url: 'https://example.com/' }),
        ])
      )
    })

    it('should hold nothing of the pages that a page links to', async () => {
      const toLinkingPage = (contentId: number, otherPageId: number) => {
        return toPage(
          `/Contents ${contentId} 0 R/Resources<</Font<</F 7 0 R>>>>` +
            `/Annots[<</Type/Annot/Subtype/Link/Rect[10 50 100 80]/Dest[${otherPageId} 0 R/Fit]>>]`
        )
      }
      const bytes = toPdf([
        '<</Type/Catalog/Pages 2 0 R>>',
        toPageTree([3, 4]),
        toLinkingPage(5, 4),
        toLinkingPage(6, 3),
        toStream(toTextContent('FIRSTPAGE')),
        toStream(toTextContent('SECONDPAGE')),
        HELVETICA,
      ])
      const [first, second] = await split(bytes, 'links')
      expect(readAllObjects(first!)).toContain('FIRSTPAGE')
      expect(readAllObjects(first!)).not.toContain('SECONDPAGE')
      expect(readAllObjects(second!)).not.toContain('FIRSTPAGE')
    })

    it('should hold nothing of the form fields of other pages that share a parent field', async () => {
      const toWidget = (name: string, value: string, pageId: number) => {
        return `<</Type/Annot/Subtype/Widget/Rect[10 10 100 40]/Parent 7 0 R/FT/Tx/T(${name})/V(${value})/P ${pageId} 0 R>>`
      }
      const bytes = toPdf([
        '<</Type/Catalog/Pages 2 0 R/AcroForm<</Fields[7 0 R]>>>>',
        toPageTree([3, 4]),
        toPage('/Annots[5 0 R]'),
        toPage('/Annots[6 0 R]'),
        toWidget('name', 'PAGEONE', 3),
        toWidget('secret', 'PAGETWO', 4),
        '<</T(person)/Kids[5 0 R 6 0 R]>>',
      ])
      const [first] = await split(bytes, 'shared')
      const objects = readAllObjects(first!)
      expect(objects).toContain('PAGEONE')
      expect(objects).not.toContain('PAGETWO')
      expect(objects).not.toContain('secret')
    })
  })

  describe('passwords', () => {
    it('should write files with the password of the file, when it has one', async () => {
      const paths = await split(USER_PASSWORD_PDF, 'password', USER_PASSWORD)
      for (const filepath of paths) {
        await expect(pdfGetPageTexts(filepath)).rejects.toThrow('No password given')
      }
      await expect(pdfGetPageTexts(paths[1]!, { password: USER_PASSWORD })).resolves.toEqual(['to'])
    })

    it('should split a file that has only an owner password without one', async () => {
      const paths = await split(OWNER_ONLY_PDF, 'owner')
      await expect(
        Promise.all(
          paths.map((filepath) => {
            return pdfGetPageTexts(filepath)
          })
        )
      ).resolves.toEqual([['one'], ['two'], ['']])
    })
  })

  describe('refusals', () => {
    it('should make no directory and write nothing for a file that is missing', async () => {
      const outputDirpath = path.join(temp.dirpath, 'of-missing')
      await expect(pdfSplitPages(path.join(temp.dirpath, 'missing.pdf'), outputDirpath)).rejects.toThrow('ENOENT')
      expect(fs.existsSync(outputDirpath)).toBe(false)
    })

    it('should make no directory and write nothing for a file that is no PDF, empty or cut off', async () => {
      const refused = {
        'this is no PDF': 'Invalid PDF structure',
        '': 'The PDF file is empty',
        [toTextPdf(['one']).toString('latin1', 0, 40)]: 'Invalid PDF structure',
      }
      for (const [content, error] of Object.entries(refused)) {
        await expect(split(content, 'of-no-pdf')).rejects.toThrow(error)
      }
      expect(fs.existsSync(path.join(temp.dirpath, 'of-no-pdf'))).toBe(false)
    })

    it('should make no directory and write nothing for a password that is wrong or not given', async () => {
      await expect(split(USER_PASSWORD_PDF, 'of-password')).rejects.toThrow('No password given')
      await expect(split(USER_PASSWORD_PDF, 'of-password', 'wrong')).rejects.toThrow('Incorrect Password')
      expect(fs.existsSync(path.join(temp.dirpath, 'of-password'))).toBe(false)
    })
  })

  describe('damaged files', () => {
    it('should split a file that is cut off after its last page', async () => {
      const whole = toTextPdf(['one', 'two'])
      const paths = await split(whole.subarray(0, whole.indexOf('startxref')), 'cut')
      await expect(
        Promise.all(
          paths.map((filepath) => {
            return pdfGetPageTexts(filepath)
          })
        )
      ).resolves.toEqual([['one'], ['two']])
    })

    it('should reject for a page that cannot be copied, with its number, and keep the files of the pages before it', async () => {
      const { getDocumentProxy: openWithUnpdf } = await vi.importActual<typeof Unpdf>('unpdf')
      vi.mocked(getDocumentProxy).mockImplementationOnce(async (source, options) => {
        const pdf = await openWithUnpdf(source, options)
        const extractPages = pdf.extractPages.bind(pdf)
        // what pdf.js gives when it fails, which its type does not say: here for the second page
        vi.spyOn(pdf, 'extractPages').mockImplementation(async ([page]) => {
          return page?.includePages?.[0] === 1 ? (null as never) : extractPages([page!])
        })
        return pdf
      })
      await expect(split(toTextPdf(['one', 'two', 'three']), 'failed')).rejects.toThrow(
        'Page 2 is damaged and cannot be copied'
      )
      expect(fs.readdirSync(path.join(temp.dirpath, 'failed'))).toEqual(['1.pdf'])
    })
  })
})

function split(bytes: Buffer | string, directory: string, password?: string): Promise<string[]> {
  return pdfSplitPages(temp.writePdf(bytes), path.join(temp.dirpath, directory), { password })
}

async function readAnnotations(filepath: string) {
  const pdf = await getDocumentProxy(new Uint8Array(fs.readFileSync(filepath)))
  return (await pdf.getPage(1)).getAnnotations()
}

/** All that a file holds, not only what a page shows: its packed streams unpacked. */
function readAllObjects(filepath: string): string {
  const file = fs.readFileSync(filepath, 'latin1')
  return file.replace(
    /(\/FlateDecode[^>]*>> stream\n)([^]*?)(?=\nendstream)/g,
    (_, head: string, data: string) => {
      return head + zlib.inflateSync(Buffer.from(data, 'latin1')).toString('latin1')
    }
  )
}
