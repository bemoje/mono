import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { readTaskRecord } from '../readTaskRecord'
import upath from 'upath'

describe(readTaskRecord.name, () => {
  let base: string
  let file: string
  const entry = {
    passedAtMs: 1,
    configFileHashes: { '.prettierrc': 'c' },
    inputFileHashes: { 'src/a.ts': 'a' },
    outputFileHashes: {},
  }

  beforeEach(() => {
    base = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'read-task-record-')))
    file = upath.join(base, 'record.json')
  })
  afterEach(() => {
    fs.removeSync(base)
  })

  it('should read the entries of a record', () => {
    fs.writeJsonSync(file, { version: 3, passed: { a: entry, b: { ...entry, passedAtMs: 2 } } })
    expect(readTaskRecord(file)).toEqual({ passed: { a: entry, b: { ...entry, passedAtMs: 2 } } })
  })

  it('should give an empty record for a file that is missing', () => {
    expect(readTaskRecord(file)).toEqual({ passed: {} })
  })

  it('should give an empty record for a file that is not JSON', () => {
    fs.writeFileSync(file, '{ "version": 3, ')
    expect(readTaskRecord(file)).toEqual({ passed: {} })
  })

  it.each([
    [{ version: 1, passed: { a: entry } }],
    [{ version: 4, passed: { a: entry } }],
    [{ passed: { a: entry } }],
    [null],
    [[]],
  ])('should give an empty record for a file of another version, or of no record: %j', (content) => {
    fs.writeJsonSync(file, content)
    expect(readTaskRecord(file)).toEqual({ passed: {} })
  })

  it.each([[null], [[entry]], ['a']])('should give an empty record when the entries are %j', (passed) => {
    fs.writeJsonSync(file, { version: 3, passed })
    expect(readTaskRecord(file)).toEqual({ passed: {} })
  })

  it.each([
    [null],
    [[]],
    [{ ...entry, passedAtMs: '1' }],
    [{ ...entry, passedAtMs: null }],
    [{ ...entry, configFileHashes: undefined }],
    [{ ...entry, inputFileHashes: [] }],
    [{ ...entry, inputFileHashes: { 'src/a.ts': 1 } }],
    [{ ...entry, outputFileHashes: null }],
  ])('should drop an entry whose shape does not fit: %j', (wrong) => {
    fs.writeJsonSync(file, { version: 3, passed: { a: entry, b: wrong } })
    expect(readTaskRecord(file)).toEqual({ passed: { a: entry } })
  })

  it('should keep only the fields of an entry that it knows', () => {
    fs.writeJsonSync(file, { version: 3, passed: { a: { ...entry, other: 1 } } })
    expect(readTaskRecord(file)).toEqual({ passed: { a: entry } })
  })

  it('should keep names and paths that are also names of an object', () => {
    const odd = { ...entry, inputFileHashes: { constructor: 'x' } }
    fs.writeFileSync(file, JSON.stringify({ version: 3, passed: { ['__proto__']: odd, toString: entry } }))
    const { passed } = readTaskRecord(file)
    expect(Object.keys(passed)).toEqual(['__proto__', 'toString'])
    expect(Object.getOwnPropertyDescriptor(passed, '__proto__')?.value).toEqual(odd)
  })
})
