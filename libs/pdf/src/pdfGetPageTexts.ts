import type { PdfPageTextsOptions } from './types/PdfPageTextsOptions'
import { pdfIteratePageTexts } from './pdfIteratePageTexts'

/**
 * Reads the text of all the pages of a PDF file at once. A page with no text, as a scanned one, is `''`.
 * @throws A `RangeError` for a first or last page that is no page of the file, or a first after the last.
 */
export async function pdfGetPageTexts(filepath: string, options?: PdfPageTextsOptions): Promise<string[]> {
  return Array.fromAsync(pdfIteratePageTexts(filepath, options))
}
