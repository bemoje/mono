import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'os'
import path from 'path'
import { updateJsonFile } from '../src/updateJsonFile'
import { vi } from 'vitest'
import { removeWhenFree } from '../src/removeWhenFree'

describe(updateJsonFile.name, () => {
  let dir: string
  const file = (name: string) => {
    return path.join(dir, name)
  }

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'updateJsonFile-'))
  })
  afterAll(() => {
    return removeWhenFree(dir)
  })

  it('examples', async () => {
    const testFile = file('examples.json')

    // Create JSON file
    expect(
      await updateJsonFile(testFile, () => {
        return { name: 'test', value: 42 }
      })
    ).toEqual({
      name: 'test',
      value: 42,
    })

    // Update existing JSON
    expect(
      await updateJsonFile(testFile, (data: object) => {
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

  it('should give the default value to the update, and create the file and its directories, when there is no file', async () => {
    const testFile = file('nested/dir/default.json')

    const result = await updateJsonFile(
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

  it('should create the file also when the update returns the default value as it is', async () => {
    const testFile = file('unchanged-default.json')

    await updateJsonFile(
      testFile,
      (data) => {
        return data
      },
      { created: true }
    )

    expect(fs.readJsonSync(testFile)).toEqual({ created: true })
  })

  it('should throw, and leave the file as it is, when the file is not JSON', async () => {
    const testFile = file('malformed.json')
    const asWritten = '{ not json'
    fs.outputFileSync(testFile, asWritten)
    const update = vi.fn((data: object) => {
      return data
    })

    await expect(updateJsonFile(testFile, update, { recovered: true })).rejects.toThrow(SyntaxError)

    expect(update).not.toHaveBeenCalled()
    expect(fs.readFileSync(testFile, 'utf8')).toBe(asWritten)
  })

  it('should throw, and leave the file as it is, when the file is empty', async () => {
    const testFile = file('empty.json')
    fs.outputFileSync(testFile, '')

    await expect(
      updateJsonFile(testFile, (data: object) => {
        return data
      })
    ).rejects.toThrow(SyntaxError)

    expect(fs.readFileSync(testFile, 'utf8')).toBe('')
  })

  it('should throw, and leave the path as it is, when the file cannot be read', async () => {
    const testDir = file('a-directory.json')
    fs.ensureDirSync(testDir)

    await expect(
      updateJsonFile(testDir, (data: object) => {
        return data
      })
    ).rejects.toThrow(/EISDIR/)

    expect(fs.statSync(testDir).isDirectory()).toBe(true)
  })

  it('should await an async update', async () => {
    const testFile = file('async.json')

    const result = await updateJsonFile(
      testFile,
      async (data) => {
        await new Promise((resolve) => {
          return setTimeout(resolve, 10)
        })
        return { ...data, async: true }
      },
      { initial: true }
    )

    expect(result).toEqual({ initial: true, async: true })
    expect(fs.readJsonSync(testFile)).toEqual({ initial: true, async: true })
  })

  it('should write the file indented by two spaces, with a newline at the end', async () => {
    const testFile = file('format.json')

    await updateJsonFile(testFile, () => {
      return { a: 1, list: [1, 2] }
    })

    expect(fs.readFileSync(testFile, 'utf8')).toBe('{\n  "a": 1,\n  "list": [\n    1,\n    2\n  ]\n}\n')
  })

  it('should leave the file as it is when the update changes nothing', async () => {
    const testFile = file('untouched.json')
    const asWritten = '{"a":1,   "list":[1,2]}'
    fs.outputFileSync(testFile, asWritten)

    const result = await updateJsonFile(testFile, (data: object) => {
      return { ...data }
    })

    expect(result).toEqual({ a: 1, list: [1, 2] })
    expect(fs.readFileSync(testFile, 'utf8')).toBe(asWritten)
  })

  it('should write the file when the update changes the object it is given, in place', async () => {
    const testFile = file('in-place.json')
    fs.outputJsonSync(testFile, { count: 1 })

    await updateJsonFile(testFile, (data: { count: number }) => {
      data.count += 1
      return data
    })

    expect(fs.readJsonSync(testFile)).toEqual({ count: 2 })
  })

  it('should give the update an object whose properties can be read and set, without a type for it', async () => {
    const testFile = file('untyped.json')
    fs.outputJsonSync(testFile, { version: '1.0.0' })

    const result = await updateJsonFile(testFile, (pkg) => {
      pkg.version = '2.0.0'
      return pkg
    })

    expect(result).toEqual({ version: '2.0.0' })
    expectTypeOf(result).toEqualTypeOf<Record<string, unknown>>()
  })

  it('should throw an error the read throws as it is, and any other value as the cause of an Error', async () => {
    const testFile = file('thrown-null.json')
    const update = vi.fn((data: object) => {
      return data
    })
    const error = new Error('read failed')
    vi.spyOn(fs, 'readJson').mockRejectedValueOnce(error).mockRejectedValueOnce(null)

    try {
      await expect(updateJsonFile(testFile, update)).rejects.toBe(error)
      const wrapped = updateJsonFile(testFile, update)
      await expect(wrapped).rejects.toBeInstanceOf(Error)
      await expect(wrapped).rejects.toMatchObject({ cause: null })
    } finally {
      vi.restoreAllMocks()
    }

    expect(update).not.toHaveBeenCalled()
    expect(fs.existsSync(testFile)).toBe(false)
  })
})
