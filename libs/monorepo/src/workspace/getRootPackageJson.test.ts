// @reads package.json

import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import { getRootPackageJson } from './getRootPackageJson'
import { getRootPackageJsonPath } from './getRootPackageJsonPath'
import { it } from 'vitest'
import upath from 'upath'

describe(getRootPackageJsonPath.name, () => {
  it('should return a path ending with package.json', () => {
    const result = getRootPackageJsonPath()
    expect(result).toMatch(/package\.json$/)
  })

  it('should return the package.json of the repo root', () => {
    expect(getRootPackageJsonPath()).toBe(upath.join(getRepoRootDirpath(), 'package.json'))
  })

  it('should return a normalized path with forward slashes', () => {
    const result = getRootPackageJsonPath()
    expect(result).not.toContain('\\')
  })
})

describe(getRootPackageJson.name, () => {
  it('should return a valid package.json object', async () => {
    const pkg = await getRootPackageJson()
    expect(pkg).toBeDefined()
    expect(typeof pkg).toBe('object')
  })

  it('should have a name property', async () => {
    const pkg = await getRootPackageJson()
    expect(pkg.name).toBeDefined()
    expect(typeof pkg.name).toBe('string')
  })

  it('should have workspaces defined', async () => {
    const pkg = await getRootPackageJson()
    expect(pkg.workspaces).toBeDefined()
    expect(Array.isArray(pkg.workspaces)).toBe(true)
    expect(pkg.workspaces.length).toBeGreaterThan(0)
  })
})
