import { afterEach } from 'vitest'
import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { hashOfFile } from '../hashOfFile'
import { hashOfWorkspaceSource } from '../hashOfWorkspaceSource'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { readdirSync: vi.fn() } }
})
vi.mock('../hashOfFile', () => {
  return {
    hashOfFile: vi.fn((file: string) => {
      return `hash of ${file}`
    }),
  }
})

const workspace = createTestWorkspace('@fix/a', 'libs/a')
const hashWith = (files: string[], hashOf?: (file: string) => string) => {
  vi.mocked(fs.readdirSync).mockReturnValue(files as never)
  if (hashOf) {
    vi.mocked(hashOfFile).mockImplementation(hashOf)
  }
  return hashOfWorkspaceSource(workspace)
}

describe(hashOfWorkspaceSource.name, () => {
  afterEach(() => {
    vi.mocked(hashOfFile).mockImplementation((file) => {
      return `hash of ${file}`
    })
  })

  it('should hash the files of src from the repo root, whatever the order they are listed in', () => {
    const hash = hashWith(['b.ts', 'a.ts'])
    expect(
      vi.mocked(hashOfFile).mock.calls.map(([file]) => {
        return file
      })
    ).toContain('libs/a/src/a.ts')
    expect(hashWith(['a.ts', 'b.ts'])).toBe(hash)
  })

  it('should leave out the tests and the files that are not .ts', () => {
    expect(hashWith(['a.ts', 'a.test.ts', 'tests', 'tests/b.spec.ts', 'c.json', 'd.js'])).toBe(hashWith(['a.ts']))
  })

  it('should change when a file is renamed, added or edited', () => {
    const hash = hashWith(['a.ts'])
    expect(hashWith(['b.ts'])).not.toBe(hash)
    expect(hashWith(['a.ts', 'b.ts'])).not.toBe(hash)
    expect(
      hashWith(['a.ts'], () => {
        return 'edited'
      })
    ).not.toBe(hash)
  })
})
