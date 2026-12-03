import type { Logger } from '@bemoje/node/createLogger'
import { afterAll } from 'vitest'
import cp from 'child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixEmptyFilesAction } from './fix_empty_files'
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

  it('should settle with fix-empty-files for a lib that exports nothing: neither undoes what the other wrote', async () => {
    fs.outputJsonSync(upath.join(root, 'libs/none/package.json'), { name: '@fix/none' })
    fs.outputFileSync(upath.join(root, 'libs/none/src/index.ts'), '')
    fs.outputFileSync(upath.join(root, 'libs/none/src/types.ts'), 'type A = 1\n')
    const info = vi.fn()
    for (let round = 0; round < 2; round++) {
      await fixEmptyFilesAction({}, { logger: { info } as unknown as Logger })
      await fixIndexTsAction(['none'], {}, { logger })
    }
    // In the second round, fix-empty-files found nothing to delete, and fix-index-ts nothing to write
    expect(info).toHaveBeenCalledTimes(1)
    expect(
      vi.mocked(logger.log).mock.calls.filter(([file]) => String(file).includes('none/src/index.ts'))
    ).toHaveLength(1)
    expect(fs.readFileSync(upath.join(root, 'libs/none/src/index.ts'), 'utf8')).toBe('export {}\n')
  })

  it('should fail for two files of a lib with the same name, after it wrote what it could', async () => {
    fs.outputJsonSync(upath.join(root, 'libs/same/package.json'), { name: '@fix/same' })
    fs.outputFileSync(upath.join(root, 'libs/same/src/one/types.ts'), 'export type A = 1\n')
    fs.outputFileSync(upath.join(root, 'libs/same/src/two/types.ts'), 'export type B = 1\n')
    const error = vi.fn()
    await expect(
      fixIndexTsAction(['same'], {}, { logger: { log: vi.fn(), error } as unknown as Logger })
    ).rejects.toThrow('Names that stand for more than one file of a lib: libs/same/package.json "./types"')
    expect(error).toHaveBeenCalledWith(
      'libs/same/package.json: exports: "./types" is the name of 2 files (src/one/types.ts, src/two/types.ts), and stands for the last of them only. Give each file of a lib a name of its own.'
    )
    expect(fs.readFileSync(upath.join(root, 'libs/same/src/index.ts'), 'utf8')).toBe(
      "export * from './one/types'\nexport * from './two/types'\n"
    )
    fs.removeSync(upath.join(root, 'libs/same'))
  })

  it('should leave out the libs that are ignored or not asked for', async () => {
    fs.outputFileSync(upath.join(root, 'libs/a b/src/two.ts'), 'export const two = 2\n')
    await fixIndexTsAction(['other'], {}, { logger })
    await fixIndexTsAction([], { ignore: ['a b'] }, { logger })
    expect(fs.readFileSync(upath.join(root, 'libs/a b/src/index.ts'), 'utf8')).toBe("export * from './one'\n")
  })
})
