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
import { parseRepoConfig } from '@bemoje/monorepo/parseRepoConfig'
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
  const logger = { info: vi.fn(), log: vi.fn(), debug: vi.fn(), warn: vi.fn() } as unknown as Logger
  afterAll(() => fs.removeSync(root))

  it('should write nothing on a dry run: no lib folder, and the tsconfig paths as they were', async () => {
    const pathsBefore = fs.readFileSync(upath.join(root, 'tsconfig.paths.json'), 'utf8')
    await createLibsWorkspaceAction('new', { dryRun: true }, { logger })
    expect(fs.existsSync(upath.join(root, 'libs/new'))).toBe(false)
    expect(fs.readFileSync(upath.join(root, 'tsconfig.paths.json'), 'utf8')).toBe(pathsBefore)
    expect(logger.info).toHaveBeenCalledWith(`dryRun. Not written: ${upath.join(root, 'libs/new/package.json')}`)
  })

  it('should print on a dry run what it would write into each file, after the line that names it', async () => {
    vi.mocked(logger.info).mockClear()
    vi.mocked(logger.log).mockClear()
    await createLibsWorkspaceAction('new', { dryRun: true }, { logger })
    const indexTs = upath.join(root, 'libs/new/src/index.ts')
    expect(logger.info).toHaveBeenCalledWith(`dryRun. Not written: ${indexTs}`)
    expect(logger.log).toHaveBeenCalledWith('export {}\n')
    // tsconfig.paths.json, tsup.config.mjs, package.json, README.md, tsconfig.json and src/index.ts
    expect(logger.log).toHaveBeenCalledTimes(6)
  })

  it('should print nothing on a quiet dry run', async () => {
    vi.mocked(logger.log).mockClear()
    await createLibsWorkspaceAction('new', { dryRun: true, quiet: true }, { logger })
    expect(logger.log).not.toHaveBeenCalled()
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

  // The repo above has no repo.config.ts: it gets the built-in templates
  it('should write the templates that the devkit part of repo.config.ts sets, and say where those of a devkit.config.json go now', async () => {
    const other = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-workspace-')))
    fs.copySync(upath.join(root, 'package.json'), upath.join(other, 'package.json'))
    fs.copySync(upath.join(root, 'tsconfig.paths.json'), upath.join(other, 'tsconfig.paths.json'))
    fs.copySync(upath.join(root, 'libs/a'), upath.join(other, 'libs/a'))
    fs.outputFileSync(
      upath.join(other, 'repo.config.ts'),
      `export default ${JSON.stringify({ ...parseRepoConfig({}).config, devkit: { templates: { files: { tsup: ['export default {}', ''] } } } })}\n`
    )
    fs.outputJsonSync(upath.join(other, 'devkit.config.json'), { templates: {} })
    vi.mocked(getRepoRootDirpath).mockReturnValue(other)
    const lines = { info: vi.fn(), log: vi.fn(), debug: vi.fn(), warn: vi.fn() } as unknown as Logger
    try {
      await createLibsWorkspaceAction('new', { dryRun: true }, { logger: lines })
      expect(lines.info).toHaveBeenCalledWith(
        `dryRun. Not written: ${upath.join(other, 'libs/new/tsup.config.mjs')}`
      )
      expect(lines.log).toHaveBeenCalledWith('export default {}\n')
      expect(lines.warn).toHaveBeenCalledTimes(1)
      expect(lines.warn).toHaveBeenCalledWith(expect.stringContaining('devkit.config.json is not read any more'))
    } finally {
      vi.mocked(getRepoRootDirpath).mockReturnValue(root)
      fs.removeSync(other)
    }
  })
})
