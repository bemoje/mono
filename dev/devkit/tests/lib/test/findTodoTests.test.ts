import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findTodoTests } from '../../../src/lib/test/findTodoTests'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { pathExists: vi.fn(), readFile: vi.fn() } }
})

describe(findTodoTests.name, () => {
  const texts = new Map([
    ['a.test.ts', "it('done', () => {})\nit.todo('first')\nit.todo('second')"],
    ['b.test.ts', "it.todo('third')"],
  ])

  beforeEach(() => {
    vi.mocked(fs.pathExists).mockImplementation(async (filepath: string) => {
      return texts.has(filepath)
    })
    // The first file is read last
    vi.mocked(fs.readFile).mockImplementation((async (filepath: string) => {
      await new Promise((resolve) => {
        setTimeout(resolve, filepath === 'a.test.ts' ? 5 : 0)
      })
      const text = texts.get(filepath)
      if (text === undefined) {
        throw new Error(`ENOENT: ${filepath}`)
      }
      return text
    }) as never)
  })

  it('should give the tests only named of every file, in the order of the files', async () => {
    expect(await findTodoTests(['a.test.ts', 'b.test.ts'])).toEqual([
      { filepath: 'a.test.ts', line: 2, name: 'first' },
      { filepath: 'a.test.ts', line: 3, name: 'second' },
      { filepath: 'b.test.ts', line: 1, name: 'third' },
    ])
  })

  it('should skip a file that is not there', async () => {
    expect(await findTodoTests(['gone.test.ts', 'b.test.ts'])).toEqual([
      { filepath: 'b.test.ts', line: 1, name: 'third' },
    ])
  })
})
