import type { PDFDocumentProxy } from 'unpdf/pdfjs'
import type { PdfOptions } from '../types/PdfOptions'

// VerbosityLevel.ERRORS of pdf.js: its warnings would go to the console
const ERRORS_ONLY = 0

/** Opens a PDF file with pdf.js, which says what is wrong with one that it cannot open. */
export async function openPdf(
  bytes: Uint8Array,
  options: PdfOptions & { BinaryDataFactory?: object }
): Promise<PDFDocumentProxy> {
  const { getDocumentProxy } = await import('unpdf')
  // a copy: pdf.js takes over the buffer that it is given
  return getDocumentProxy(new Uint8Array(bytes), { ...options, verbosity: ERRORS_ONLY })
}
