import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { readTaskRecord } from '../readTaskRecord'
import upath from 'upath'
import { vi } from 'vitest'
import { writeTaskRecord } from '../writeTaskRecord'

describe(writeTaskRecord.name, () => {
  let base: string
  let file: string
  const record = {
    passed: {
      a: { passedAtMs: 1, configFileHashes: {}, inputFileHashes: { 'src/a.ts': 'a' }, outputFileHashes: {} },
    },
  }

  beforeEach(() => {
    base = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'write-task-record-')))
    file = upath.join(base, '.cache/tasks/record.json')
  })
  afterEach(() => {
    vi.restoreAllMocks()
    fs.removeSync(base)
  })

  it('should write the record with its version, making the folder', () => {
    writeTaskRecord(file, record)
    expect(fs.readJsonSync(file)).toEqual({ version: 3, ...record })
    expect(readTaskRecord(file)).toEqual(record)
  })

  it('should write it whole over what was there, and leave no other file', () => {
    writeTaskRecord(file, record)
    writeTaskRecord(file, { passed: {} })
    expect(readTaskRecord(file)).toEqual({ passed: {} })
    expect(fs.readdirSync(upath.dirname(file))).toEqual(['record.json'])
  })

  it('should write to a file beside it, then rename that over it', () => {
    const rename = vi.spyOn(fs, 'renameSync')
    writeTaskRecord(file, record)
    expect(rename).toHaveBeenCalledTimes(1)
    const [from, to] = rename.mock.calls[0]
    expect(upath.dirname(String(from))).toBe(upath.dirname(file))
    expect(to).toBe(file)
  })
})
