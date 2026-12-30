import type { PDFDocumentProxy } from 'unpdf/pdfjs'
import type { PdfPageTextsOptions } from './types/PdfPageTextsOptions'
import fs from 'node:fs'
import zlib from 'node:zlib'
import { openPdf } from './internal/openPdf'

/**
 * Reads the text of the pages of a PDF file, each when it is asked for. A page with no text, as a scanned one, is `''`.
 * @throws A `RangeError` for a first or last page that is no page of the file, or a first after the last.
 */
export async function* pdfIteratePageTexts(
  filepath: string,
  options: PdfPageTextsOptions = {}
): AsyncGenerator<string> {
  const { begin, end, password } = options
  const { extractText } = await import('unpdf')
  const { BinaryDataFactory, missingCharacterMaps } = createDataReader()
  const pdf = await openPdf(await fs.promises.readFile(filepath), { password, BinaryDataFactory })
  try {
    const { first, last } = toPageRange({ begin, end }, pdf.numPages)
    for (let pageNumber = first; pageNumber <= last; pageNumber++) {
      const [text] = (await extractText(pdf, { pages: [pageNumber] })).text
      if (missingCharacterMaps.length) {
        throw new Error(`Page ${pageNumber} needs pdfjs-dist installed, for ${missingCharacterMaps.join(', ')}`)
      }
      if (text === '') {
        await assertContentIsWhole(pdf, pageNumber)
      }
      yield text
    }
  } finally {
    await pdf.loadingTask.destroy()
  }
}

type DataDirectories = { cMapUrl?: string | null; standardFontDataUrl?: string | null }
type DataFile = { kind: keyof DataDirectories; filename: string }

// What pdf.js reads its data files with. It leaves out a text whose character
// map is not there, as in some Chinese, Japanese and Korean files, and says so
// only on the console: the names of those maps are kept here. unpdf comes with
// none, and gives the directory of `pdfjs-dist` when that is installed.
function createDataReader() {
  const missingCharacterMaps: string[] = []

  class BinaryDataFactory {
    readonly directories: DataDirectories

    constructor(directories: DataDirectories) {
      this.directories = directories
    }

    async fetch({ kind, filename }: DataFile): Promise<Uint8Array> {
      const directory = this.directories[kind]
      if (directory) {
        return new Uint8Array(await fs.promises.readFile(directory + filename))
      }
      if (kind === 'cMapUrl') {
        missingCharacterMaps.push(filename.replace('.bcmap', ''))
      }
      throw new Error(`There is no directory for ${filename}`)
    }
  }

  return { BinaryDataFactory, missingCharacterMaps }
}

function toPageRange({ begin, end }: PdfPageTextsOptions, pageCount: number) {
  for (const pageNumber of [begin, end]) {
    if (pageNumber !== undefined && !isPageNumber(pageNumber, pageCount)) {
      throw new RangeError(`There is no page ${pageNumber} in a PDF of ${pageCount} pages`)
    }
  }
  if (begin !== undefined && end !== undefined && begin > end) {
    throw new RangeError(`The first page, ${begin}, is after the last, ${end}`)
  }
  return { first: begin ?? 1, last: end ?? pageCount }
}

function isPageNumber(pageNumber: number, pageCount: number): boolean {
  return Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= pageCount
}

// Throws for a page whose content cannot be unpacked: pdf.js reads one as a
// page with no text
async function assertContentIsWhole(pdf: PDFDocumentProxy, pageNumber: number): Promise<void> {
  try {
    for (const { filter, data } of await readContentStreams(pdf, pageNumber)) {
      if (filter && !STANDARD_FILTER.test(filter)) {
        throw new TypeError(`There is no encoding ${filter}`)
      }
      if (filter === 'FlateDecode' && data.length) {
        unpackAsPdfReadersDo(data)
      }
    }
  } catch (error) {
    throw new Error(`The content of page ${pageNumber} is damaged`, { cause: error })
  }
}

const STANDARD_FILTER =
  /^(?:ASCIIHex|ASCII85|LZW|Flate|RunLength|CCITTFax|JBIG2|DCT|JPX|Brotli)Decode$|^(?:AHx|A85|LZW|Fl|RL|CCF|DCT|Crypt)$/

// Without the two bytes in front and the checksum at the end, and also when it
// is cut off
function unpackAsPdfReadersDo(data: Buffer): Buffer {
  return zlib.inflateRawSync(data.subarray(2), { finishFlush: zlib.constants.Z_SYNC_FLUSH })
}

// The content of a page as it is in the file, still packed: read from the file
// that pdf.js writes of the page alone
async function readContentStreams(pdf: PDFDocumentProxy, pageNumber: number) {
  const extracted: Uint8Array | null = await pdf.extractPages([
    { document: null, includePages: [pageNumber - 1] },
    // pdf.js encrypts what it writes of an encrypted file, but not of two
    // files. It reads the whole buffer of the second, so not a Buffer, which
    // shares its buffer with others
    { document: new TextEncoder().encode(BLANK_PDF) },
  ])
  // pdf.js says why only on the console
  if (!extracted) {
    throw new Error('pdf.js cannot copy the page')
  }
  const file = Buffer.from(extracted).toString('latin1')
  const pageId = / \/Kids \[(\d+) 0 R/.exec(file)?.[1]
  // a split gives at least one part
  const page = findObject(file, pageId).split('\nendobj\n')[0]!
  const contents = / \/Contents ((?:\d+ 0 R)|\[[\dR ]+\])/.exec(page)?.[1] ?? ''
  // a stream has an object of its own: a reference to none is to a list of them
  const listId = /^(\d+) 0 R$/.exec(contents)?.[1]
  const list = listId && !findObject(file, listId) ? readPackedList(file, listId) : contents
  return Array.from(list.matchAll(/(\d+) 0 R/g)).flatMap(([, id]) => {
    return readStream(findObject(file, id)) ?? []
  })
}

// The file from the start of the object of this number, `''` when it has none
// of its own
function findObject(file: string, id: string | undefined): string {
  return file.split(`\n${id} 0 obj\n`)[1] ?? ''
}

// The stream that an object starts with, when it is one
function readStream(object: string) {
  const [head, dictionary] = /^(<<[^]*?>>) stream\n/.exec(object) ?? []
  if (!head || !dictionary) {
    return
  }
  const length = Number(/ \/Length (\d+)/.exec(dictionary)?.[1])
  const filter = / \/Filter \[?\/(\w+)/.exec(dictionary)?.[1]
  return { dictionary, filter, data: Buffer.from(object.slice(head.length, head.length + length), 'latin1') }
}

// The list that has this number, `''` when it is none. pdf.js packs each
// object that is no stream into one stream: the number and the offset of each,
// and from `/First` on the objects.
function readPackedList(file: string, id: string): string {
  const objects = file.split(/\n\d+ 0 obj\n/).find((object) => {
    return object.startsWith('<< /Type /ObjStm')
  })
  // there is one: an object with no place of its own is packed
  const { dictionary, filter, data } = readStream(objects!)!
  const text = (filter ? zlib.inflateSync(data) : data).toString('latin1')
  const first = Number(/ \/First (\d+)/.exec(dictionary)?.[1])
  const [, offset] = new RegExp(`^(?:\\d+\\s+\\d+\\s+)*?${id}\\s+(\\d+)`).exec(text)!
  return /^\s*\[[\dR ]+\]/.exec(text.slice(first + Number(offset)))?.[0] ?? ''
}

const BLANK_PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 1 1]>>endobj
trailer<</Root 1 0 R>>`
