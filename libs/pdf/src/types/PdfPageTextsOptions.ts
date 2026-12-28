import type { PdfOptions } from './PdfOptions'

/** Which pages to read the text of: all of them when none is given. */
export type PdfPageTextsOptions = PdfOptions & {
  /** The first page, counted from 1. */
  begin?: number
  /** The last page, itself included. */
  end?: number
}
