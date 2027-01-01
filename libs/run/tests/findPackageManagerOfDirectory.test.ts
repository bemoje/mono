import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findPackageManagerOfDirectory } from '../src/findPackageManagerOfDirectory'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// Fixture repos, each saying its package manager its own way
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'package-manager-'))
const repo = (name: string, files: Record<string, unknown>) => {
  const root = path.join(base, name)
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
    fs.writeFileSync(path.join(root, file), typeof content === 'string' ? content : JSON.stringify(content))
  }
  return root
}
const pnpmRepo = repo('pnpm', { 'package.json': { packageManager: 'pnpm@9.15.0' }, 'libs/a/package.json': {} })
const npmRepo = repo('npm', { 'package.json': {}, 'package-lock.json': {} })
// The field says it before a lock file of the same directory; a nearer directory before a farther one
const both = repo('both', { 'package.json': { packageManager: 'pnpm@9.0.0' }, 'yarn.lock': '' })
const nested = repo('nested', {
  'package.json': { packageManager: 'yarn@4.19.0' },
  'inner/pnpm-lock.yaml': '',
  'inner/package.json': '{ not json',
  'other/package.json': { packageManager: 'bun@1.0.0' },
  'third/package.json': { packageManager: 42 },
  'fourth/package.json': 'null',
})

describe(findPackageManagerOfDirectory.name, () => {
  afterEach(() => {
    return vi.restoreAllMocks()
  })
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should know it by the packageManager field, from a directory of the repo up', () => {
    expect(findPackageManagerOfDirectory(pnpmRepo)).toBe('pnpm')
    expect(findPackageManagerOfDirectory(path.join(pnpmRepo, 'libs/a'))).toBe('pnpm')
    expect(findPackageManagerOfDirectory(both)).toBe('pnpm')
  })

  it('should know it by the lock file where no field says, the nearest directory first', () => {
    expect(findPackageManagerOfDirectory(npmRepo)).toBe('npm')
    expect(findPackageManagerOfDirectory(path.join(nested, 'inner'))).toBe('pnpm')
    for (const directory of ['other', 'third', 'fourth']) {
      expect(findPackageManagerOfDirectory(path.join(nested, directory))).toBe('yarn')
    }
  })

  it('should be npm where nothing says', () => {
    const exists = fs.existsSync
    vi.spyOn(fs, 'existsSync').mockImplementation((file) => {
      return String(file).startsWith(base) && exists(file)
    })
    expect(findPackageManagerOfDirectory(path.join(base, 'nowhere'))).toBe('npm')
  })

  it('should throw what is no failure to read a package.json', () => {
    vi.spyOn(fs, 'readFileSync').mockImplementation(() => {
      throw new TypeError('broken')
    })
    expect(() => {
      findPackageManagerOfDirectory(npmRepo)
    }).toThrow('broken')
  })
})
