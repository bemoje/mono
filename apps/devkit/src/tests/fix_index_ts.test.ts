import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { CheckFailedError } from '../lib/CheckFailedError'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixIndexTs } from '../commands/fix_index_ts'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

const RULE =
  'the rule of what a lib exports (one export a file, named as the file, values in src/ and types in src/types/)'

describe(fixIndexTs.name, () => {
  const dirs: string[] = []
  afterEach(() => {
    return dirs.splice(0).forEach((dir) => {
      return fs.removeSync(dir)
    })
  })

  /** A repo in a temporary folder whose name has a space, which is the repo root of the code under test. */
  function createRepo(files: Record<string, string | object>) {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix index ts ')))
    dirs.push(root)
    fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'root', workspaces: ['libs/*'] })
    for (const [file, content] of Object.entries(files)) {
      if (typeof content === 'string') {
        fs.outputFileSync(upath.join(root, file), content)
      } else {
        fs.outputJsonSync(upath.join(root, file), content)
      }
    }
    vi.mocked(getRepoRootDirpath).mockReturnValue(root)
    return root
  }

  function createLogger() {
    const logger: ConsoleLike = { log: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }
    return logger
  }

  const lib = {
    'libs/a b/package.json': { name: '@fix/a' },
    'libs/a b/src/one.ts': 'export const one = 1\n',
    // The test of the index where it was before it moved to src/tests/
    'libs/a b/src/index.test.ts': 'old test\n',
  }

  it('should write the index, its test and the exports, remove the old test, and name each file from the root', async () => {
    const root = createRepo(lib)
    const logger = createLogger()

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
    const root = createRepo(lib)
    await fixIndexTs({ isFix: true }, { logger: createLogger() })
    const indexTs = upath.join(root, 'libs/a b/src/index.ts')
    const modifiedAt = fs.statSync(indexTs).mtimeMs
    const logger = createLogger()

    await fixIndexTs({ isFix: true }, { logger })

    expect(logger.log).not.toHaveBeenCalled()
    expect(fs.statSync(indexTs).mtimeMs).toBe(modifiedAt)
  })

  it('should write the index of a lib that exports nothing as a module, not an empty file', async () => {
    const root = createRepo({
      'libs/none/package.json': { name: '@fix/none' },
      'libs/none/src/index.ts': '',
      // Only a file internal to the lib, in a folder of src/
      'libs/none/src/internal/types.ts': 'export type types = 1\n',
    })
    const logger = createLogger()

    await fixIndexTs({ isFix: true }, { logger })

    expect(fs.readFileSync(upath.join(root, 'libs/none/src/index.ts'), 'utf8')).toBe('export {}\n')
    expect(vi.mocked(logger.log).mock.calls).toContainEqual(['libs/none/src/index.ts'])
    vi.mocked(logger.log).mockClear()
    await fixIndexTs({ isFix: true }, { logger })
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should fail for what breaks the rule of what a lib exports, after it wrote what it could', async () => {
    const root = createRepo({
      'libs/same/package.json': { name: '@fix/same' },
      'libs/same/src/empty.ts': 'const empty = 1\n',
      'libs/same/src/types.ts': 'export const types = 1\n',
      'libs/same/src/types/types.ts': 'export type types = 1\n',
    })
    const logger = createLogger()

    await expect(fixIndexTs({ isFix: true }, { logger })).rejects.toThrow(
      `What breaks ${RULE}: libs/same/src/empty.ts export, libs/same/package.json "./types"`
    )

    expect(logger.error).toHaveBeenCalledWith(
      'libs/same/src/empty.ts: a file in src/ is one export of the lib: a value named as the file (empty), and nothing else: no default export. It exports: nothing. A thing that only this file uses stays in it, without export; one that another file uses has a file of its own, named after it.'
    )
    expect(logger.error).toHaveBeenCalledWith(
      'libs/same/package.json: exports: "./types" is the name of two files, libs/same/src/types.ts and libs/same/src/types/types.ts, and stands for the last of them only. Give each file of a lib a name of its own.'
    )
    expect(fs.readFileSync(upath.join(root, 'libs/same/src/index.ts'), 'utf8')).toBe(
      "export { types } from './types'\nexport type { types } from './types/types'\n"
    )
  })

  it('should only check without isFix: write and remove nothing, and fail once naming every file and problem', async () => {
    const root = createRepo({
      ...lib,
      'libs/same/package.json': { name: '@fix/same' },
      'libs/same/src/empty.ts': 'const empty = 1\n',
    })
    const logger = createLogger()

    await expect(fixIndexTs({ isFix: false }, { logger })).rejects.toMatchObject({
      message: [
        'The index files of the libs are not as they should be:',
        'libs/a b/package.json: to be written',
        'libs/a b/src/index.ts: to be written',
        'libs/a b/src/tests/index.test.ts: to be written',
        'libs/same/package.json: to be written',
        'libs/same/src/index.ts: to be written',
        'libs/same/src/tests/index.test.ts: to be written',
        'libs/a b/src/index.test.ts: to be removed, the test of the index is in src/tests/',
        `libs/same/src/empty.ts export: breaks ${RULE}`,
      ].join('\n'),
    })
    await expect(fixIndexTs({ isFix: false }, { logger })).rejects.toBeInstanceOf(CheckFailedError)

    expect(fs.existsSync(upath.join(root, 'libs/a b/src/index.ts'))).toBe(false)
    expect(fs.existsSync(upath.join(root, 'libs/same/src/index.ts'))).toBe(false)
    expect(fs.existsSync(upath.join(root, 'libs/a b/src/index.test.ts'))).toBe(true)
    expect(fs.readJsonSync(upath.join(root, 'libs/a b/package.json'))).toEqual({ name: '@fix/a' })
    // Printed too: the summary of a run shows the first line of the message only
    expect(logger.error).toHaveBeenCalledWith('libs/a b/src/index.ts: to be written')
    expect(logger.error).toHaveBeenCalledWith(
      'libs/a b/src/index.test.ts: to be removed, the test of the index is in src/tests/'
    )
    expect(logger.log).not.toHaveBeenCalled()

    fs.removeSync(upath.join(root, 'libs/same'))
    await fixIndexTs({ isFix: true }, { logger })
    await expect(fixIndexTs({ isFix: false }, { logger })).resolves.toBeUndefined()
  })
})
