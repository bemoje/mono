// @reads prettier.config.ts

import type { Logger } from '@bemoje/node/createLogger'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createLibsWorkspaceAction } from './create_workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import { spliceReadmeExports } from '../lib/spliceReadmeExports'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => ({ getRepoRootDirpath: vi.fn() }))
vi.mock('../lib/cliExec', () => ({ cliExec: vi.fn() }))

describe(createLibsWorkspaceAction.name, () => {
  // A repo with one lib in the scope @fix, whose tsconfig.paths.json is laid out the way prettier lays it out, and
  // the prettier config of this repo: a module, as the repo's own package.json says, or node warns when it loads it
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-workspace-')))
  fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'root', type: 'module', workspaces: ['libs/*'] })
  fs.outputFileSync(
    upath.join(root, 'tsconfig.paths.json'),
    [
      '{',
      '  "compilerOptions": {',
      '    "paths": {',
      '      "@fix/a": ["./libs/a/src/index.ts"]',
      '    }',
      '  }',
      '}',
      '',
    ].join('\n')
  )
  fs.outputJsonSync(upath.join(root, 'libs/a/package.json'), { name: '@fix/a' })
  fs.copySync(
    upath.join(import.meta.dirname, '../../../../prettier.config.ts'),
    upath.join(root, 'prettier.config.ts')
  )
  vi.mocked(getRepoRootDirpath).mockReturnValue(root)
  const logger = { info: vi.fn(), log: vi.fn(), debug: vi.fn() } as unknown as Logger
  afterAll(() => fs.removeSync(root))

  it('should write nothing on a dry run: no lib folder, and the tsconfig paths as they were', async () => {
    const pathsBefore = fs.readFileSync(upath.join(root, 'tsconfig.paths.json'), 'utf8')
    await createLibsWorkspaceAction('new', { dryRun: true }, { logger })
    expect(fs.existsSync(upath.join(root, 'libs/new'))).toBe(false)
    expect(fs.readFileSync(upath.join(root, 'tsconfig.paths.json'), 'utf8')).toBe(pathsBefore)
    expect(logger.info).toHaveBeenCalledWith(`dryRun. Not written: ${upath.join(root, 'libs/new/package.json')}`)
  })

  describe('a lib that is created', () => {
    beforeAll(async () => {
      await createLibsWorkspaceAction('new', {}, { logger })
    })

    it('should leave tsconfig.paths.json the way prettier lays it out', () => {
      expect(fs.readFileSync(upath.join(root, 'tsconfig.paths.json'), 'utf8')).toBe(
        [
          '{',
          '  "compilerOptions": {',
          '    "paths": {',
          '      "@fix/a": ["./libs/a/src/index.ts"],',
          '      "@fix/new": ["./libs/new/src/index.ts"]',
          '    }',
          '  }',
          '}',
          '',
        ].join('\n')
      )
    })

    it('should give the lib a README that build-readme can write the exports into', () => {
      const readme = fs.readFileSync(upath.join(root, 'libs/new/README.md'), 'utf8')
      expect(() => spliceReadmeExports(readme, ['- one'], 'README.md')).not.toThrow()
    })

    it('should give the lib an index that is a module, which fix-empty-files does not delete', () => {
      expect(fs.readFileSync(upath.join(root, 'libs/new/src/index.ts'), 'utf8')).toBe('export {}\n')
    })
  })
})
