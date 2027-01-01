import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'os'
import path from 'path'
import { updateJsonFileSync } from '../src/updateJsonFileSync'
import { vi } from 'vitest'
import { removeWhenFree } from '../src/removeWhenFree'

describe(updateJsonFileSync.name, () => {
  let dir: string
  const file = (name: string) => {
    return path.join(dir, name)
  }

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'updateJsonFileSync-'))
  })
  afterAll(() => {
    return removeWhenFree(dir)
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

  it('should give the update an object whose properties can be read and set, without a type for it', () => {
    const testFile = file('untyped.json')
    fs.outputJsonSync(testFile, { version: '1.0.0' })

    const result = updateJsonFileSync(testFile, (pkg) => {
      pkg.version = '2.0.0'
      return pkg
    })

    expect(result).toEqual({ version: '2.0.0' })
    expectTypeOf(result).toEqualTypeOf<Record<string, unknown>>()
  })

  it('should throw an error the read throws as it is, and any other value as the cause of an Error', () => {
    const testFile = file('thrown-null.json')
    const update = vi.fn((data: object) => {
      return data
    })
    const error = new Error('read failed')
    vi.spyOn(fs, 'readJsonSync')
      .mockImplementationOnce(() => {
        throw error
      })
      .mockImplementationOnce(() => {
        // eslint-disable-next-line no-throw-literal -- a thrown null is what this test is about
        throw null
      })

    try {
      expect(thrownBy(testFile, update)).toBe(error)
      const wrapped = thrownBy(testFile, update)
      expect(wrapped).toBeInstanceOf(Error)
      expect(wrapped).toMatchObject({ cause: null })
    } finally {
      vi.restoreAllMocks()
    }

    expect(update).not.toHaveBeenCalled()
    expect(fs.existsSync(testFile)).toBe(false)
  })
})

/** What a call throws. */
function thrownBy(...args: Parameters<typeof updateJsonFileSync>): unknown {
  try {
    updateJsonFileSync(...args)
  } catch (error) {
    return error
  }
  return 'nothing was thrown'
}
