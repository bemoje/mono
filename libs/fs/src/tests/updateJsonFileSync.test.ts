import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'os'
import path from 'path'
import { updateJsonFileSync } from '../updateJsonFileSync'
import { vi } from 'vitest'

describe(updateJsonFileSync.name, () => {
  let dir: string
  const file = (name: string) => {
    return path.join(dir, name)
  }

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'updateJsonFileSync-'))
  })
  afterAll(() => {
    return fs.removeSync(dir)
  })

  it('examples', () => {
    const testFile = file('examples.json')

    // Create JSON file
    expect(
      updateJsonFileSync(testFile, () => {
        return { name: 'test', value: 42 }
      })
    ).toEqual({ name: 'test', value: 42 })

    // Update existing JSON
    expect(
      updateJsonFileSync(testFile, (data: object) => {
        return { ...data, updated: true }
      })
    ).toEqual({
      name: 'test',
      value: 42,
      updated: true,
    })

    // Verify file content
    expect(fs.readJsonSync(testFile)).toEqual({ name: 'test', value: 42, updated: true })
  })

  it('should give the default value to the update, and create the file and its directories, when there is no file', () => {
    const testFile = file('nested/dir/default.json')

    const result = updateJsonFileSync(
      testFile,
      (data) => {
        return { ...data, count: data.count + 1 }
      },
      {
        default: true,
        count: 0,
      }
    )

    expect(result).toEqual({ default: true, count: 1 })
    expect(fs.readJsonSync(testFile)).toEqual({ default: true, count: 1 })
  })

  it('should create the file also when the update returns the default value as it is', () => {
    const testFile = file('unchanged-default.json')

    updateJsonFileSync(
      testFile,
      (data) => {
        return data
      },
      { created: true }
    )

    expect(fs.readJsonSync(testFile)).toEqual({ created: true })
  })

  it('should throw, and leave the file as it is, when the file is not JSON', () => {
    const testFile = file('malformed.json')
    const asWritten = '{ not json'
    fs.outputFileSync(testFile, asWritten)
    const update = vi.fn((data: object) => {
      return data
    })

    expect(() => {
      return updateJsonFileSync(testFile, update, { recovered: true })
    }).toThrow(SyntaxError)

    expect(update).not.toHaveBeenCalled()
    expect(fs.readFileSync(testFile, 'utf8')).toBe(asWritten)
  })

  it('should throw, and leave the file as it is, when the file is empty', () => {
    const testFile = file('empty.json')
    fs.outputFileSync(testFile, '')

    expect(() => {
      return updateJsonFileSync(testFile, (data: object) => {
        return data
      })
    }).toThrow(SyntaxError)

    expect(fs.readFileSync(testFile, 'utf8')).toBe('')
  })

  it('should throw, and leave the path as it is, when the file cannot be read', () => {
    const testDir = file('a-directory.json')
    fs.ensureDirSync(testDir)

    expect(() => {
      return updateJsonFileSync(testDir, (data: object) => {
        return data
      })
    }).toThrow(/EISDIR/)

    expect(fs.statSync(testDir).isDirectory()).toBe(true)
  })

  it('should write the file indented by two spaces, with a newline at the end', () => {
    const testFile = file('format.json')

    updateJsonFileSync(testFile, () => {
      return { a: 1, list: [1, 2] }
    })

    expect(fs.readFileSync(testFile, 'utf8')).toBe('{\n  "a": 1,\n  "list": [\n    1,\n    2\n  ]\n}\n')
  })

  it('should leave the file as it is when the update changes nothing', () => {
    const testFile = file('untouched.json')
    const asWritten = '{"a":1,   "list":[1,2]}'
    fs.outputFileSync(testFile, asWritten)

    const result = updateJsonFileSync(testFile, (data: object) => {
      return { ...data }
    })

    expect(result).toEqual({ a: 1, list: [1, 2] })
    expect(fs.readFileSync(testFile, 'utf8')).toBe(asWritten)
  })

  it('should write the file when the update changes the object it is given, in place', () => {
    const testFile = file('in-place.json')
    fs.outputJsonSync(testFile, { count: 1 })

    updateJsonFileSync(testFile, (data: { count: number }) => {
      data.count += 1
      return data
    })

    expect(fs.readJsonSync(testFile)).toEqual({ count: 2 })
  })

  it('should throw on what the read throws, as it is, when that is not an error', () => {
    const testFile = file('thrown-null.json')
    const update = vi.fn((data: object) => {
      return data
    })
    vi.spyOn(fs, 'readJsonSync').mockImplementation(() => {
      // eslint-disable-next-line no-throw-literal -- a thrown null is what this test is about
      throw null
    })

    try {
      let thrown: unknown = 'nothing was thrown'
      try {
        updateJsonFileSync(testFile, update)
      } catch (error) {
        thrown = error
      }
      expect(thrown).toBeNull()
    } finally {
      vi.restoreAllMocks()
    }

    expect(update).not.toHaveBeenCalled()
    expect(fs.existsSync(testFile)).toBe(false)
  })
})
