// @reads prettier.config.ts

import type { Logger } from '@bemoje/node/Logger'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createLibsWorkspaceAction } from './create_workspace'
import { createRequire } from 'node:module'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findPackageBin } from '@bemoje/monorepo/findPackageBin'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import { parseRepoConfig } from '@bemoje/monorepo/parseRepoConfig'
import { runInstall } from '@bemoje/monorepo/runInstall'
import { spliceReadmeExports } from '../lib/spliceReadmeExports'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})
vi.mock('@bemoje/monorepo/runInstall', () => {
  return { runInstall: vi.fn() }
})

describe(createLibsWorkspaceAction.name, () => {
  // A repo with one lib in the scope @fix, whose tsconfig.paths.json is laid out the way prettier lays it out, and
  // the prettier config of this repo: a module, as the repo's own package.json says, or node warns when it loads it
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-workspace-')))
  fs.outputJsonSync(upath.join(root, 'package.json'), {
    name: 'root',
    type: 'module',
    workspaces: ['libs/*'],
    packageManager: 'pnpm@9.15.0',
  })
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
  // prettier, installed in the repo: its bin, which loads the prettier of this repo
  fs.outputJsonSync(upath.join(root, 'node_modules/prettier/package.json'), { name: 'prettier', bin: 'bin.cjs' })
  fs.outputFileSync(
    upath.join(root, 'node_modules/prettier/bin.cjs'),
    `require(${JSON.stringify(findPackageBin('prettier', 'prettier', import.meta.dirname))})
`
  )
  // The plugin that the prettier config names, installed in the repo too: prettier looks a plugin up from the folder
  // it runs in, so it stands for the one of this repo
  fs.outputJsonSync(upath.join(root, 'node_modules/prettier-plugin-powershell/package.json'), {
    name: 'prettier-plugin-powershell',
    main: 'index.cjs',
  })
  fs.outputFileSync(
    upath.join(root, 'node_modules/prettier-plugin-powershell/index.cjs'),
    `module.exports = require(${JSON.stringify(createRequire(import.meta.url).resolve('prettier-plugin-powershell'))})
`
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
    expect(logger.info).toHaveBeenCalledWith('dryRun. Not run: pnpm install')
    expect(runInstall).not.toHaveBeenCalled()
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
    // The calls of the mocks are cleared before each test: the installs are kept as they were made
    let installs: Parameters<typeof runInstall>[]
    beforeAll(async () => {
      await createLibsWorkspaceAction('new', {}, { logger })
      installs = [...vi.mocked(runInstall).mock.calls]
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

    it('should install the repo once, in its root, with the output to the terminal', () => {
      expect(installs).toEqual([[{ cwd: root, stdio: 'inherit', throwOnFailure: true }]])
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
