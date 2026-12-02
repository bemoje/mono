import type { Logger } from '@bemoje/node/createLogger'
import { afterAll } from 'vitest'
import cp from 'child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixIndexTsAction } from './fix_index_ts'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => ({ getRepoRootDirpath: vi.fn() }))

describe(fixIndexTsAction.name, () => {
  // A repo with one lib, in a folder whose name has a space
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix index ts ')))
  fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'root', workspaces: ['libs/*'] })
  fs.outputJsonSync(upath.join(root, 'libs/a b/package.json'), { name: '@fix/a' })
  fs.outputFileSync(upath.join(root, 'libs/a b/src/one.ts'), 'export const one = 1\n')
  vi.mocked(getRepoRootDirpath).mockReturnValue(root)
  const logger = { log: vi.fn() } as unknown as Logger
  afterAll(() => fs.removeSync(root))

  it('should write the index, its test and the exports, and stage each file as an argument of its own', async () => {
    const execFileSync = vi.spyOn(cp, 'execFileSync').mockReturnValue('' as never)
    await fixIndexTsAction([], { addToStaged: true }, { logger })
    expect(fs.readFileSync(upath.join(root, 'libs/a b/src/index.ts'), 'utf8')).toBe("export * from './one'\n")
    expect(fs.readJsonSync(upath.join(root, 'libs/a b/package.json')).exports).toEqual({
      '.': './src/index.ts',
      './one': './src/one.ts',
    })
    expect(execFileSync).toHaveBeenCalledWith(
      'git',
      ['add', '--', 'libs/a b/package.json', 'libs/a b/src/index.ts', 'libs/a b/src/index.test.ts'],
      { cwd: root, stdio: 'inherit' }
    )
    execFileSync.mockRestore()
  })

  it('should stage nothing when nothing changed', async () => {
    const execFileSync = vi.spyOn(cp, 'execFileSync').mockReturnValue('' as never)
    const execSync = vi.spyOn(cp, 'execSync').mockReturnValue('' as never)
    await fixIndexTsAction([], { addToStaged: true }, { logger })
    expect(execFileSync).not.toHaveBeenCalled()
    expect(execSync).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })

  it('should leave out the libs that are ignored or not asked for', async () => {
    fs.outputFileSync(upath.join(root, 'libs/a b/src/two.ts'), 'export const two = 2\n')
    await fixIndexTsAction(['other'], {}, { logger })
    await fixIndexTsAction([], { ignore: ['a b'] }, { logger })
    expect(fs.readFileSync(upath.join(root, 'libs/a b/src/index.ts'), 'utf8')).toBe("export * from './one'\n")
  })
})
