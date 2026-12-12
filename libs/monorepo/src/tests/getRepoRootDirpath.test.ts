// @reads package.json libs/monorepo/package.json

import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

describe('getRepoRootDirpath', () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  // A monorepo in a folder of the fixture repo, with its patterns in the object form that yarn 1 also allows
  let inner: string

  beforeAll(() => {
    fixture = createFixtureRepo()
    inner = upath.join(fixture.root, 'inner')
    fs.outputJsonSync(upath.join(inner, 'package.json'), { workspaces: { packages: ['packages/*'] } })
    fs.outputJsonSync(upath.join(inner, 'packages/x/package.json'), { name: 'x' })
    fs.outputFileSync(upath.join(fixture.root, 'broken/package.json'), 'not json')
    fs.outputJsonSync(upath.join(fixture.root, 'no-patterns/package.json'), { workspaces: [] })
  })
  afterAll(() => {
    return fixture.cleanup()
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should return the directory whose package.json has workspaces patterns', () => {
    expect(getRepoRootDirpath(fixture.root)).toBe(fixture.root)
  })

  it('should look upward from a directory inside the repo, past a package.json without patterns', () => {
    expect(getRepoRootDirpath(upath.join(fixture.root, 'libs/a/src/nested'))).toBe(fixture.root)
  })

  it('should return a normalized path', () => {
    expect(getRepoRootDirpath(upath.join(fixture.root, 'libs/b').replaceAll('/', '\\'))).toBe(fixture.root)
  })

  it('should pass by a package.json that cannot be read, and one with an empty list of patterns', () => {
    expect(getRepoRootDirpath(upath.join(fixture.root, 'broken'))).toBe(fixture.root)
    expect(getRepoRootDirpath(upath.join(fixture.root, 'no-patterns'))).toBe(fixture.root)
  })

  it('should take the object form of workspaces, and the closest repo when one is inside another', () => {
    expect(getRepoRootDirpath(upath.join(inner, 'packages/x'))).toBe(inner)
  })

  it('should default to the current working directory', () => {
    const root = getRepoRootDirpath()
    expect(root).toBe(getRepoRootDirpath(process.cwd()))
    expect(fs.existsSync(upath.join(root, 'libs/monorepo/package.json'))).toBe(true)
  })

  it('should look again when the current working directory has changed', () => {
    const cwd = vi.spyOn(process, 'cwd')
    cwd.mockReturnValue(upath.join(fixture.root, 'libs/a'))
    expect(getRepoRootDirpath()).toBe(fixture.root)
    cwd.mockReturnValue(inner)
    expect(getRepoRootDirpath()).toBe(inner)
  })

  it('should not look again for a directory it has answered for', () => {
    const from = upath.join(fixture.root, 'apps/app')
    getRepoRootDirpath(from)
    const read = vi.spyOn(fs, 'readJsonSync')
    expect(getRepoRootDirpath(from)).toBe(fixture.root)
    expect(read).not.toHaveBeenCalled()
  })

  it('should throw when no directory, from the given one and up, has such a package.json', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false)
    const from = upath.join(fixture.root, 'libs/a/src')
    expect(() => {
      return getRepoRootDirpath(from)
    }).toThrow(`No package.json with "workspaces" in ${from} or in a directory above it.`)
  })
})
