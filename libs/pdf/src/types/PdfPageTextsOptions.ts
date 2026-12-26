import type { PdfOptions } from './PdfOptions'

export type PdfPageTextsOptions = PdfOptions & {
  /** The first page, counted from 1. */
  begin?: number
  /** The last page, itself included. */
  end?: number
}
