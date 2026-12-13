import type { FileHashes } from './types/FileHashes'
import type { TaskRecord } from './types/TaskRecord'
import type { TaskRecordEntry } from './types/TaskRecordEntry'
import fs from 'fs-extra'
import { recordVersion } from './internal/recordVersion'

/**
 * Reads the record of a root. A file that is missing, is not JSON or is of another version counts as empty; an entry
 * whose shape does not fit is dropped.
 */
export function readTaskRecord(file: string): TaskRecord {
  let parsed: unknown
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return { passed: {} }
  }
  if (!isPlainObject(parsed) || parsed.version !== recordVersion || !isPlainObject(parsed.passed)) {
    return { passed: {} }
  }
  const entries: [string, TaskRecordEntry][] = []
  for (const [name, value] of Object.entries(parsed.passed)) {
    const entry = entryOf(value)
    if (entry) {
      entries.push([name, entry])
    }
  }
  // fromEntries makes each name a property of its own, also one such as `__proto__`
  return { passed: Object.fromEntries(entries) }
}

/** An entry with the fields it should have, or undefined when its shape does not fit. */
function entryOf(value: unknown): TaskRecordEntry | undefined {
  if (!isPlainObject(value)) {
    return undefined
  }
  const { passedAtMs, configFileHashes, inputFileHashes, outputFileHashes } = value
  return typeof passedAtMs === 'number' &&
    isFileHashes(configFileHashes) &&
    isFileHashes(inputFileHashes) &&
    isFileHashes(outputFileHashes)
    ? { passedAtMs, configFileHashes, inputFileHashes, outputFileHashes }
    : undefined
}

function isFileHashes(value: unknown): value is FileHashes {
  return (
    isPlainObject(value) &&
    Object.values(value).every((hash) => {
      return typeof hash === 'string'
    })
  )
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
