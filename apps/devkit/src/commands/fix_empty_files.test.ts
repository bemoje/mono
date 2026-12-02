import type { Logger } from '@bemoje/node/createLogger'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { removeEmptyFiles } from './fix_empty_files'
import upath from 'upath'
import { vi } from 'vitest'

describe(removeEmptyFiles.name, () => {
  const dirs: string[] = []
  afterEach(() => dirs.splice(0).forEach((dir) => fs.removeSync(dir)))

  it('should delete the empty files among those given, and only those, and say which', async () => {
    const dir = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-empty-files-')))
    dirs.push(dir)
    fs.outputFileSync(upath.join(dir, 'libs/a/src/empty.ts'), '')
    fs.outputFileSync(upath.join(dir, 'libs/a/src/full.ts'), 'export {}\n')
    fs.outputFileSync(upath.join(dir, 'libs/a/src/other-empty.ts'), '')
    fs.ensureDirSync(upath.join(dir, 'libs/a/folder'))
    const info = vi.fn()

    const removed = await removeEmptyFiles(
      ['libs/a/src/full.ts', 'libs/a/src/empty.ts', 'libs/a/src/gone.ts', 'libs/a/folder'],
      { info } as unknown as Logger,
      dir
    )

    expect(removed).toEqual(['libs/a/src/empty.ts'])
    expect(fs.existsSync(upath.join(dir, 'libs/a/src/empty.ts'))).toBe(false)
    expect(fs.existsSync(upath.join(dir, 'libs/a/src/full.ts'))).toBe(true)
    expect(fs.existsSync(upath.join(dir, 'libs/a/src/other-empty.ts'))).toBe(true)
    expect(fs.existsSync(upath.join(dir, 'libs/a/folder'))).toBe(true)
    expect(info).toHaveBeenCalledWith('Deleting empty file:', 'libs/a/src/empty.ts')
  })
})
