import type { Logger } from '@bemoje/node/Logger'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixIndexTs } from '../commands/fix_index_ts'
import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from '@bemoje/monorepo/getEmptyWorkspaceFiles'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import { removeEmptyFiles } from '../commands/fix_empty_files'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

describe(fixIndexTs.name, () => {
  // A repo with one lib, in a folder whose name has a space
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix index ts ')))
  fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'root', workspaces: ['libs/*'] })
  fs.outputJsonSync(upath.join(root, 'libs/a b/package.json'), { name: '@fix/a' })
  fs.outputFileSync(upath.join(root, 'libs/a b/src/one.ts'), 'export const one = 1\n')
  // The test of the index where it was before it moved to src/tests/
  fs.outputFileSync(upath.join(root, 'libs/a b/src/index.test.ts'), 'old test\n')
  vi.mocked(getRepoRootDirpath).mockReturnValue(root)
  const logger = { log: vi.fn() } as unknown as Logger
  afterAll(() => {
    return fs.removeSync(root)
  })

  it('should write the index, its test and the exports, remove the old test, and name each file from the root', async () => {
    await fixIndexTs({ isFix: true }, { logger })
    expect(fs.readFileSync(upath.join(root, 'libs/a b/src/index.ts'), 'utf8')).toBe(
      "export { one } from './one'\n"
    )
    expect(fs.readFileSync(upath.join(root, 'libs/a b/src/tests/index.test.ts'), 'utf8')).toContain(
      "from '../index'"
    )
    expect(fs.existsSync(upath.join(root, 'libs/a b/src/index.test.ts'))).toBe(false)
    expect(fs.readJsonSync(upath.join(root, 'libs/a b/package.json')).exports).toEqual({
      '.': './src/index.ts',
      './one': './src/one.ts',
    })
    expect(vi.mocked(logger.log).mock.calls).toEqual([
      ['libs/a b/package.json'],
      ['libs/a b/src/index.ts'],
      ['libs/a b/src/tests/index.test.ts'],
      ['libs/a b/src/index.test.ts: removed'],
    ])
  })

  it('should write and name nothing when nothing changed', async () => {
    vi.mocked(logger.log).mockClear()
    await fixIndexTs({ isFix: true }, { logger })
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should settle with the removal of empty files for a lib that exports nothing: neither undoes what the other wrote', async () => {
    fs.outputJsonSync(upath.join(root, 'libs/none/package.json'), { name: '@fix/none' })
    fs.outputFileSync(upath.join(root, 'libs/none/src/index.ts'), '')
    // Only a file internal to the lib, in a folder of src/
    fs.outputFileSync(upath.join(root, 'libs/none/src/internal/types.ts'), 'export type types = 1\n')
    const info = vi.fn()
    for (let round = 0; round < 2; round++) {
      await removeEmptyFiles(getEmptyWorkspaceFiles(root), { info } as unknown as Logger, root, { isFix: true })
      await fixIndexTs({ isFix: true }, { logger })
    }
    // In the second round, the removal found nothing to delete, and fixIndexTs nothing to write
    expect(info).toHaveBeenCalledTimes(1)
    expect(
      vi.mocked(logger.log).mock.calls.filter(([file]) => {
        return String(file).includes('none/src/index.ts')
      })
    ).toHaveLength(1)
    expect(fs.readFileSync(upath.join(root, 'libs/none/src/index.ts'), 'utf8')).toBe('export {}\n')
  })

  it('should fail for what breaks the rule of what a lib exports, after it wrote what it could', async () => {
    fs.outputJsonSync(upath.join(root, 'libs/same/package.json'), { name: '@fix/same' })
    fs.outputFileSync(upath.join(root, 'libs/same/src/empty.ts'), 'const empty = 1\n')
    fs.outputFileSync(upath.join(root, 'libs/same/src/types.ts'), 'export const types = 1\n')
    fs.outputFileSync(upath.join(root, 'libs/same/src/types/types.ts'), 'export type types = 1\n')
    const error = vi.fn()
    await expect(
      fixIndexTs({ isFix: true }, { logger: { log: vi.fn(), error } as unknown as Logger })
    ).rejects.toThrow(
      'What breaks the rule of what a lib exports (one export a file, named as the file, values in src/ and types in src/types/): libs/same/src/empty.ts export, libs/same/package.json "./types"'
    )
    expect(error).toHaveBeenCalledWith(
      'libs/same/src/empty.ts: a file in src/ is one export of the lib: a value named as the file (empty), and nothing else: no default export. It exports: nothing. A thing that only this file uses stays in it, without export; one that another file uses has a file of its own, named after it.'
    )
    expect(error).toHaveBeenCalledWith(
      'libs/same/package.json: exports: "./types" is the name of two files, libs/same/src/types.ts and libs/same/src/types/types.ts, and stands for the last of them only. Give each file of a lib a name of its own.'
    )
    expect(fs.readFileSync(upath.join(root, 'libs/same/src/index.ts'), 'utf8')).toBe(
      "export { types } from './types'\nexport type { types } from './types/types'\n"
    )
    fs.removeSync(upath.join(root, 'libs/same'))
  })

  it('should only check without isFix: write and remove nothing, and fail once naming every file and problem', async () => {
    // Lib "a b" has a new file since its index was written, and its old test of the index again
    fs.outputFileSync(upath.join(root, 'libs/a b/src/two.ts'), 'export const two = 2\n')
    fs.outputFileSync(upath.join(root, 'libs/a b/src/index.test.ts'), 'old test\n')
    fs.outputJsonSync(upath.join(root, 'libs/same/package.json'), { name: '@fix/same' })
    fs.outputFileSync(upath.join(root, 'libs/same/src/empty.ts'), 'const empty = 1\n')
    const log = vi.fn()
    const error = vi.fn()

    await expect(
      fixIndexTs({ isFix: false }, { logger: { log, error } as unknown as Logger })
    ).rejects.toMatchObject({
      message: [
        'The index files of the libs are not as they should be:',
        'libs/a b/package.json: to be written',
        'libs/a b/src/index.ts: to be written',
        'libs/same/package.json: to be written',
        'libs/same/src/index.ts: to be written',
        'libs/same/src/tests/index.test.ts: to be written',
        'libs/a b/src/index.test.ts: to be removed, the test of the index is in src/tests/',
        'libs/same/src/empty.ts export: breaks the rule of what a lib exports (one export a file, named as the file, values in src/ and types in src/types/)',
      ].join('\n'),
    })

    expect(fs.readFileSync(upath.join(root, 'libs/a b/src/index.ts'), 'utf8')).toBe(
      "export { one } from './one'\n"
    )
    expect(fs.existsSync(upath.join(root, 'libs/a b/src/index.test.ts'))).toBe(true)
    expect(fs.existsSync(upath.join(root, 'libs/same/src/index.ts'))).toBe(false)
    // Printed too: the summary of a run shows the first line of the message only
    expect(error).toHaveBeenCalledWith('libs/a b/src/index.ts: to be written')
    expect(error).toHaveBeenCalledWith(
      'libs/a b/src/index.test.ts: to be removed, the test of the index is in src/tests/'
    )
    expect(log).not.toHaveBeenCalled()

    fs.removeSync(upath.join(root, 'libs/same'))
    await fixIndexTs({ isFix: true }, { logger })
    await expect(fixIndexTs({ isFix: false }, { logger })).resolves.toBeUndefined()
  })
})
