import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getFileAndArgumentsThatStartPackageManager } from '../../src/internal/getFileAndArgumentsThatStartPackageManager'
import { it } from 'vitest'
import path from 'node:path'
import { vi } from 'vitest'

describe(getFileAndArgumentsThatStartPackageManager.name, () => {
  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  it('should start the package manager on the PATH by its name', () => {
    vi.stubEnv('COREPACK_ROOT', undefined)
    expect(getFileAndArgumentsThatStartPackageManager('yarn', ['run', 'x'])).toEqual({
      file: 'yarn',
      fileArguments: ['run', 'x'],
    })
  })

  it('should start the one of corepack with this node when corepack started this, except npm', () => {
    vi.stubEnv('COREPACK_ROOT', '/corepack')
    expect(getFileAndArgumentsThatStartPackageManager('pnpm', ['install'])).toEqual({
      file: process.execPath,
      fileArguments: [path.join('/corepack', 'dist', 'pnpm.js'), 'install'],
    })
    expect(getFileAndArgumentsThatStartPackageManager('npm', ['ci']).file).toBe('npm')
  })
})
