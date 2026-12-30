import repo from '../../../../../repo.config.ts'
import type { StoredReport } from './StoredReport'
import fs from 'fs-extra'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { storedReportPath } from './storedReportPath'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'
import { setTimeout as wait } from 'node:timers/promises'

// What Windows answers, for a while, when the file that is replaced is open in
// another program
const RETRY_CODES = new Set(['EPERM', 'EBUSY', 'EACCES'])
const ATTEMPTS = 5
const WAIT_MS = 200

/**
 * Writes the file of a report, whole or not at all: beside its place first, then moved onto it, so that no reader sees
 * half of one.
 *
 * @throws If it cannot be written, or is a link or behind one.
 */
export async function writeStoredReport(
  /** The root of the checkout. */
  root: string,
  report: StoredReport
): Promise<void> {
  const target = resolveRemovable(root, storedReportPath(report.name))
  const { dir, name, ext } = upath.parse(target)
  const beside = resolveRemovable(root, `${dir}/${name}.${process.pid}.${repo.extnamePrefixes.temp}${ext}`)
  try {
    await fs.outputJson(beside, report)
    await moveOnto(root, beside, target)
  } catch (error) {
    await fs.remove(beside)
    throw toError(error)
  }
}

async function moveOnto(root: string, from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await fs.rename(resolveRemovable(root, from), resolveRemovable(root, to))
      return
    } catch (error) {
      if (attempt >= ATTEMPTS || !RETRY_CODES.has((error as NodeJS.ErrnoException).code!)) {
        throw toError(error)
      }
      await wait(WAIT_MS)
    }
  }
}
