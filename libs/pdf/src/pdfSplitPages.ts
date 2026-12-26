import type { PdfOptions } from './types/PdfOptions'
import fs from 'node:fs'
import path from 'node:path'
import { openPdf } from './internal/openPdf'

/**
 * Writes each page of a PDF file to a file of its own, without a password: `1.pdf`, `2.pdf`, with zeros in front to the
 * same length. Makes the folder and replaces files of the same name.
 * @returns The paths of the files, in the order of the pages.
 */
export async function pdfSplitPages(
  filepath: string,
  outputDirpath: string,
  options: PdfOptions = {}
): Promise<string[]> {
  const source = await loadForSplitting(filepath, options.password)
  const { PDFDocument } = await import('@cantoo/pdf-lib')
  const pageIndices = source.getPageIndices()
  const nameLength = String(pageIndices.length).length
  await fs.promises.mkdir(outputDirpath, { recursive: true })
  const pagePaths: string[] = []
  for (const pageIndex of pageIndices) {
    const single = await PDFDocument.create()
    const [page] = await single.copyPages(source, [pageIndex])
    single.addPage(page)
    const pagePath = path.join(outputDirpath, `${String(pageIndex + 1).padStart(nameLength, '0')}.pdf`)
    await fs.promises.writeFile(pagePath, await single.save())
    pagePaths.push(pagePath)
  }
  return pagePaths
}

async function loadForSplitting(filepath: string, password: string | undefined) {
  const bytes = await fs.promises.readFile(filepath)
  // pdf.js first: pdf-lib opens some cut-off files as if they had fewer pages, and words its errors otherwise
  const checked = await openPdf(bytes, password)
  await checked.loadingTask.destroy()
  const { PDFDocument } = await import('@cantoo/pdf-lib')
  // '' and not undefined: it opens a file that has only an owner password
  return PDFDocument.load(bytes, { password: password ?? '', updateMetadata: false })
}
