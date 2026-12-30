import type { StoredReport } from '@bemoje/devkit/src/lib/report/StoredReport'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { resolveInFolder } from '@bemoje/devkit/src/repo/files/resolveInFolder'
import { storedReportPath } from '@bemoje/devkit/src/lib/report/storedReportPath'
import { toError } from '@bemoje/fn/toError'

/** The stored report of the checkout; none when it is not there, is no JSON, or is a link or behind one. */
export function readStoredReport(checkout: string, name: string): StoredReport | undefined {
  const { resolved, links } = resolveInFolder(checkout, storedReportPath(name))
  // Devkit writes through no link, so what one leads to is no report of its
  if (links.length) {
    return undefined
  }
  try {
    // The cast holds because devkit alone writes the file, whole or not at all
    return JSON.parse(fs.readFileSync(resolved, 'utf8')) as StoredReport
  } catch (error) {
    // The file is made again, whatever is wrong with it
    if (isFileSystemError(error) || error instanceof SyntaxError) {
      return undefined
    }
    throw toError(error)
  }
}
