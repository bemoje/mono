import type { PDFDocument } from '@cantoo/pdf-lib'
import type { PdfPageTextsOptions } from './types/PdfPageTextsOptions'
import fs from 'node:fs'
import { loadPdfLibDocument } from './internal/loadPdfLibDocument'
import { openPdf } from './internal/openPdf'

/**
 * Reads the text of the pages of a PDF file, each when it is asked for. A page with no text, as a scanned one, is `''`.
 * @throws A `RangeError` for a `begin` or `end` that is no page of the file, or a `begin` after the `end`.
 */
export async function* pdfIteratePageTexts(
  filepath: string,
  options: PdfPageTextsOptions = {}
): AsyncGenerator<string> {
  const { begin, end, password } = options
  const { extractText } = await import('unpdf')
  const bytes = await fs.promises.readFile(filepath)
  const { BinaryDataFactory, missingCharacterMaps } = createDataReader()
  const pdf = await openPdf(bytes, { password, BinaryDataFactory })
  const assertContentIsWhole = createContentCheck(bytes, password)
  try {
    const { first, last } = toPageRange({ begin, end }, pdf.numPages)
    for (let pageNumber = first; pageNumber <= last; pageNumber++) {
      const [text] = (await extractText(pdf, { pages: [pageNumber] })).text
      if (missingCharacterMaps.length) {
        throw new Error(`Page ${pageNumber} needs pdfjs-dist installed, for ${missingCharacterMaps.join(', ')}`)
      }
      if (text === '') {
        await assertContentIsWhole(pageNumber)
      }
      yield text
    }
  } finally {
    await pdf.loadingTask.destroy()
  }
}

type DataFolders = { cMapUrl?: string | null; standardFontDataUrl?: string | null }
type DataFile = { kind: keyof DataFolders; filename: string }

/**
 * What pdf.js reads its data files with. It leaves out a text whose character map is not there, as in some Chinese,
 * Japanese and Korean files, and says so only on the console: the names of those maps are kept here. unpdf comes with
 * none, and gives the folder of `pdfjs-dist` when that is installed.
 */
function createDataReader() {
  const missingCharacterMaps: string[] = []

  class BinaryDataFactory {
    readonly folders: DataFolders

    constructor(folders: DataFolders) {
      this.folders = folders
    }

    async fetch({ kind, filename }: DataFile): Promise<Uint8Array> {
      const folder = this.folders[kind]
      if (folder) {
        return new Uint8Array(await fs.promises.readFile(folder + filename))
      }
      if (kind === 'cMapUrl') {
        missingCharacterMaps.push(filename.replace('.bcmap', ''))
      }
      throw new Error(`There is no folder for ${filename}`)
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

/** Makes a function that throws for a page whose content is damaged: pdf.js reads one as a page with no text. */
function createContentCheck(bytes: Uint8Array, password: string | undefined) {
  let loading: Promise<PDFDocument | null> | undefined

  return async function assertContentIsWhole(pageNumber: number): Promise<void> {
    loading ??= loadIfPossible(bytes, password)
    const document = await loading
    if (document) {
      await decodeContent(document, pageNumber)
    }
  }
}

/** Null for a file that pdf.js can open and pdf-lib cannot: it may well be whole. */
async function loadIfPossible(bytes: Uint8Array, password: string | undefined): Promise<PDFDocument | null> {
  try {
    return await loadPdfLibDocument(bytes, password)
  } catch {
    return null
  }
}

async function decodeContent(document: PDFDocument, pageNumber: number): Promise<void> {
  const { decodePDFRawStream, PDFArray, PDFInvalidObject, PDFRawStream } = await import('@cantoo/pdf-lib')
  const contents = document.getPages()[pageNumber - 1]?.node.Contents()
  try {
    for (const part of contents instanceof PDFArray ? contents.asArray() : [contents]) {
      const stream = document.context.lookup(part)
      if (stream instanceof PDFInvalidObject) {
        throw new TypeError('It is no PDF object')
      }
      if (stream instanceof PDFRawStream) {
        decodePDFRawStream(stream).decode()
      }
    }
  } catch (error) {
    throw new Error(`The content of page ${pageNumber} is damaged`, { cause: error })
  }
}
