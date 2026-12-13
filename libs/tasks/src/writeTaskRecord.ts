import type { TaskRecord } from './types/TaskRecord'
import fs from 'fs-extra'
import { recordVersion } from './internal/recordVersion'
import upath from 'upath'

/**
 * Writes the record of a root whole: to a file beside it, then renamed over it, so that a run that dies leaves either
 * the old record or the new one.
 */
export function writeTaskRecord(file: string, record: TaskRecord): void {
  fs.mkdirSync(upath.dirname(file), { recursive: true })
  const beside = `${file}.${process.pid}.writing`
  fs.writeFileSync(beside, `${JSON.stringify({ version: recordVersion, passed: record.passed }, null, 2)}\n`)
  fs.renameSync(beside, file)
}
