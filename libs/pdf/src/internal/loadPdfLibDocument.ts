import type { PDFDocument } from '@cantoo/pdf-lib'

/** Loads a PDF file with pdf-lib, which gives the objects that a page is made of. */
export async function loadPdfLibDocument(bytes: Uint8Array, password: string | undefined): Promise<PDFDocument> {
  const { PDFDocument } = await import('@cantoo/pdf-lib')
  // '' and not undefined: it opens a file that has only an owner password
  const document = await PDFDocument.load(bytes, { password: password ?? '', updateMetadata: false })
  // now, and not at the first use: this throws for a file that lost its list of pages
  document.getPages()
  return document
}
