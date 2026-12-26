import type { PDFDocument } from '@cantoo/pdf-lib'
import type { PDFObject } from '@cantoo/pdf-lib'
import type { PDFPage } from '@cantoo/pdf-lib'
import type { PDFRef } from '@cantoo/pdf-lib'
import type { PdfOptions } from './types/PdfOptions'
import fs from 'node:fs'
import path from 'node:path'
import { loadPdfLibDocument } from './internal/loadPdfLibDocument'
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
  const copyPage = await createPageCopier(source)
  const pageIndices = source.getPageIndices()
  const nameLength = String(pageIndices.length).length
  await fs.promises.mkdir(outputDirpath, { recursive: true })
  const pagePaths: string[] = []
  for (const pageIndex of pageIndices) {
    const single = await copyPage(pageIndex)
    const pagePath = path.join(outputDirpath, `${String(pageIndex + 1).padStart(nameLength, '0')}.pdf`)
    await fs.promises.writeFile(pagePath, await single.save())
    pagePaths.push(pagePath)
  }
  return pagePaths
}

async function loadForSplitting(filepath: string, password: string | undefined): Promise<PDFDocument> {
  const bytes = await fs.promises.readFile(filepath)
  // pdf.js first: it says what is wrong with a file, and pdf-lib opens a damaged one as if it had fewer pages
  const checked = await openPdf(bytes, { password })
  const pageCount = checked.numPages
  await checked.loadingTask.destroy()
  const document = await loadPdfLibDocument(bytes, password).catch((error: unknown) => {
    throw new Error(`The PDF file is damaged and cannot be split: ${filepath}`, { cause: error })
  })
  if (document.getPageCount() !== pageCount) {
    throw new Error(
      `The PDF file is damaged and cannot be split: ${document.getPageCount()} of ${pageCount} pages found`
    )
  }
  return document
}

/**
 * Makes a function that copies a page to a document of its own. pdf-lib copies all that a page refers to, and a link or
 * a form field refers to other pages: they would come along, hidden. So every page is null in the source, but
 * while it is copied.
 */
async function createPageCopier(source: PDFDocument) {
  const { PDFDocument, PDFNull } = await import('@cantoo/pdf-lib')
  const { context } = source
  const pages = await Promise.all(source.getPages().map(findObjectsOfPage))
  for (const [ref] of pages.flat()) {
    context.assign(ref, PDFNull)
  }

  return async function copyPage(pageIndex: number): Promise<PDFDocument> {
    const objects = pages[pageIndex]
    for (const [ref, object] of objects) {
      context.assign(ref, object)
    }
    const single = await PDFDocument.create()
    const [page] = await single.copyPages(source, [pageIndex])
    single.addPage(page)
    for (const [ref] of objects) {
      context.assign(ref, PDFNull)
    }
    return single
  }
}

/** The page, its links and its form fields. */
async function findObjectsOfPage({ ref, node }: PDFPage): Promise<[PDFRef, PDFObject][]> {
  const { PDFArray, PDFName, PDFRef } = await import('@cantoo/pdf-lib')
  const objects: [PDFRef, PDFObject][] = [[ref, node]]
  const annotations = node.lookup(PDFName.Annots)
  for (const annotation of annotations instanceof PDFArray ? annotations.asArray() : []) {
    const object = node.context.lookup(annotation)
    if (annotation instanceof PDFRef && object) {
      objects.push([annotation, object])
    }
  }
  return objects
}
