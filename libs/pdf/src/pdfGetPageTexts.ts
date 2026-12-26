import type { PdfPageTextsOptions } from './types/PdfPageTextsOptions'
import { pdfIteratePageTexts } from './pdfIteratePageTexts'

/**
 * Reads the text of the pages of a PDF file, as `pdfIteratePageTexts` does, all at once.
 */
export async function pdfGetPageTexts(filepath: string, options?: PdfPageTextsOptions): Promise<string[]> {
  return Array.fromAsync(pdfIteratePageTexts(filepath, options))
}
