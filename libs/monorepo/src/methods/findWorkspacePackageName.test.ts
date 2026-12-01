import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspacePackageName } from './findWorkspacePackageName'
import { it } from 'vitest'

describe(findWorkspacePackageName.name, () => {
  it('should find a package by its full name', async () => {
    const result = await findWorkspacePackageName('@bemoje/array')
    expect(result).toBe('@bemoje/array')
  })

  it('should find a package by its short name', async () => {
    const result = await findWorkspacePackageName('array')
    expect(result).toBe('@bemoje/array')
  })

  it('should find an app by its directory name, whatever the scope of its name', async () => {
    expect(await findWorkspacePackageName('devkit')).toBe('@bemoje/devkit')
    expect(await findWorkspacePackageName('pkg-runner')).toBe('pkg-runner')
  })

  it('should return undefined for a non-existent package', async () => {
    const result = await findWorkspacePackageName('nonexistent-package-xyz')
    expect(result).toBeUndefined()
  })
})
