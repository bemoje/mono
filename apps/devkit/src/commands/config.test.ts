import type { Logger } from '@bemoje/node/createLogger'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { configAction } from './config'
import { configDirpathHook } from './config'
import { configFilepathHook } from './config'
import { describe } from 'vitest'
import { execSync } from 'node:child_process'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => ({ getRepoRootDirpath: vi.fn() }))
vi.mock('node:child_process', () => ({ execSync: vi.fn() }))

describe('config', () => {
  const dirs: string[] = []
  afterAll(() => dirs.forEach((dir) => fs.removeSync(dir)))
  afterEach(() => {
    process.exitCode = undefined
    vi.clearAllMocks()
  })
  const repoWith = (files: Record<string, string>) => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'config-command-')))
    dirs.push(root)
    for (const [file, content] of Object.entries(files)) {
      fs.outputFileSync(upath.join(root, file), content)
    }
    vi.mocked(getRepoRootDirpath).mockReturnValue(root)
    return root
  }
  const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() } as unknown as Logger

  describe(configAction.name, () => {
    it('should open repo.config.ts with the command of its devkit part', async () => {
      const root = repoWith({
        'repo.config.ts':
          "export default { tools: {}, devkit: { templates: { commands: { openFileInIDE: 'idea {{filepath}}' } } } }\n",
      })
      await configAction({}, { logger })
      expect(execSync).toHaveBeenCalledWith(`idea ${upath.join(root, 'repo.config.ts')}`)
      expect(process.exitCode).toBeUndefined()
    })

    it('should open it with the built-in command when its devkit part names none', async () => {
      const root = repoWith({ 'repo.config.ts': 'export default { tools: {} }\n' })
      await configAction({}, { logger })
      expect(execSync).toHaveBeenCalledWith(`code ${upath.join(root, 'repo.config.ts')}`)
    })

    it('should say what is missing, open nothing and exit with 1 in a repo without a repo.config.ts', async () => {
      const root = repoWith({})
      await configAction({}, { logger })
      expect(execSync).not.toHaveBeenCalled()
      expect(logger.error).toHaveBeenCalledWith(
        `There is no repo.config.ts in ${root}: devkit's settings are its devkit part (defineRepoConfig of @bemoje/monorepo).`
      )
      expect(process.exitCode).toBe(1)
    })
  })

  describe('the paths it prints', () => {
    it('should print the path of repo.config.ts, and the folder it is in', () => {
      const root = repoWith({})
      configFilepathHook({ logger })
      configDirpathHook({ logger })
      expect(vi.mocked(logger.log).mock.calls).toEqual([
        ['config file:', upath.join(root, 'repo.config.ts')],
        ['config dir:', root],
      ])
      expect(process.exitCode).toBe(0)
    })
  })
})
