import type { PdfOptions } from './types/PdfOptions'
import fs from 'node:fs'
import path from 'node:path'
import { openPdf } from './internal/openPdf'

/**
 * Writes each page of a PDF file to a file of its own, named by its number, with zeros in front to the same
 * length. Each has the password of the file, when it has one. Makes the directory and replaces files of the same
 * name.
 * @returns The paths of the files, in the order of the pages.
 */
export async function pdfSplitPages(
  filepath: string,
  outputDirpath: string,
  options: PdfOptions = {}
): Promise<string[]> {
  const pdf = await openPdf(await fs.promises.readFile(filepath), options)
  try {
    await fs.promises.mkdir(outputDirpath, { recursive: true })
    const nameLength = String(pdf.numPages).length
    const pagePaths: string[] = []
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page: Uint8Array | null = await pdf.extractPages([{ document: null, includePages: [pageNumber - 1] }])
      // pdf.js says why only on the console
      if (!page) {
        throw new Error(`Page ${pageNumber} is damaged and cannot be copied: ${filepath}`)
      }
      const pagePath = path.join(outputDirpath, `${String(pageNumber).padStart(nameLength, '0')}.pdf`)
      await fs.promises.writeFile(pagePath, page)
      pagePaths.push(pagePath)
    }
    return pagePaths
  } finally {
    await pdf.loadingTask.destroy()
  }
}
