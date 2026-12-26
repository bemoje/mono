import type { PdfPageTextsOptions } from './types/PdfPageTextsOptions'
import fs from 'node:fs'
import { openPdf } from './internal/openPdf'

/**
 * Reads the text of the pages of a PDF file, each when it is asked for. A page with no text, as a scanned one, is `''`.
 * @throws A `RangeError` for a `begin` or `end` that is no page of the file, or a `begin` after the `end`.
 */
export async function* pdfIteratePageTexts(
  filepath: string,
  options: PdfPageTextsOptions = {}
): AsyncGenerator<string> {
  const { extractText } = await import('unpdf')
  const pdf = await openPdf(await fs.promises.readFile(filepath), options.password)
  try {
    const { first, last } = toPageRange(options, pdf.numPages)
    for (let pageNumber = first; pageNumber <= last; pageNumber++) {
      const { text } = await extractText(pdf, { pages: [pageNumber] })
      yield* text
    }
  } finally {
    await pdf.loadingTask.destroy()
  }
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
