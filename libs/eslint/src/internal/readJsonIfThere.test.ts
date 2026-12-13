import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { readJsonIfThere } from './readJsonIfThere'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'read-json-if-there-'))
afterAll(() => {
  return fs.rmSync(dir, { recursive: true, force: true })
})

describe(readJsonIfThere.name, () => {
  it('should read the JSON of a file', () => {
    fs.writeFileSync(path.join(dir, 'a.json'), '{ "a": 1 }')
    expect(readJsonIfThere(path.join(dir, 'a.json'))).toEqual({ a: 1 })
  })

  it('should give undefined for a file that is not there', () => {
    expect(readJsonIfThere(path.join(dir, 'missing.json'))).toBeUndefined()
  })

  it('should throw a SyntaxError for a file that is not JSON', () => {
    fs.writeFileSync(path.join(dir, 'bad.json'), '{ "a": ')
    expect(() => {
      return readJsonIfThere(path.join(dir, 'bad.json'))
    }).toThrow(SyntaxError)
  })

  it('should let through any other failure to read, also a thrown value that is no error', () => {
    expect(() => {
      return readJsonIfThere(dir)
    }).toThrow(expect.objectContaining({ code: 'EISDIR' }))
    expect(() => {
      return readJsonIfThere('x.json', () => {
        // eslint-disable-next-line no-throw-literal -- a thrown value that is no error is what this checks
        throw 'not an error'
      })
    }).toThrow('not an error')
  })
})
