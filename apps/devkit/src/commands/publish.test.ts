import type { Logger } from '@bemoje/node/Logger'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import { publishAction } from './publish'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})
vi.mock('@bemoje/monorepo/getPublishedVersion', () => {
  return { getPublishedVersion: vi.fn() }
})
// `changeset status` finds no changesets, and npm publishes
vi.mock('@bemoje/monorepo/runRepoProgram', () => {
  return {
    runRepoProgram: vi.fn(async (name: string) =>
      name === 'changeset'
        ? { failed: true, exitCode: 1, all: 'no changesets were found' }
        : { failed: false, exitCode: 0, all: '', stdout: '', stderr: '' }
    ),
  }
})

const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'publish-')))
fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'fixture', workspaces: ['libs/*'] })
fs.outputJsonSync(upath.join(root, 'libs/a/package.json'), { name: '@fix/a', version: '2.0.0' })
vi.mocked(getRepoRootDirpath).mockReturnValue(root)

describe(publishAction.name, () => {
  const logger = { log: vi.fn(), error: vi.fn() } as unknown as Logger
  const errors = () => vi.mocked(console.error).mock.calls.flat().map(String).join('\n')
  afterEach(() => {
    vi.clearAllMocks()
    vi.restoreAllMocks()
    process.exitCode = undefined
    fs.removeSync(upath.join(root, '.dist'))
    fs.removeSync(upath.join(root, 'libs/a/dist'))
  })
  afterAll(() => fs.removeSync(root))

  it('should publish the finished build in .dist, and run npm there', async () => {
    vi.stubEnv('NPM_TOKEN', 'not-a-real-token')
    fs.outputJsonSync(upath.join(root, '.dist/libs/a/package.json'), { name: '@fix/a', version: '2.0.0' })
    await publishAction(['a'], { dryRun: true }, { logger })
    vi.unstubAllEnvs()
    expect(getPublishedVersion).toHaveBeenCalledWith('@fix/a', '2.0.0')
    const npm = vi.mocked(runRepoProgram).mock.calls.find(([command]) => command === 'npm')
    expect(npm?.[2]?.cwd).toBe(upath.join(root, '.dist/libs/a'))
    expect(process.exitCode).toBeUndefined()
  })

  it('should take the version of the build in .dist, and leave it alone when npm has it', async () => {
    fs.outputJsonSync(upath.join(root, '.dist/libs/a/package.json'), { name: '@fix/a', version: '1.0.0' })
    vi.mocked(getPublishedVersion).mockResolvedValue('1.0.0')
    await publishAction(['a'], {}, { logger })
    expect(logger.log).toHaveBeenCalledWith('already on npm (1): @fix/a')
    expect(runRepoProgram).not.toHaveBeenCalled()
  })

  describe('NPM_TOKEN from the .env file in the repo root, when the environment has none', () => {
    const envFile = upath.join(root, '.env')
    // The token that npm is run with: what the .env file holds here is no real token
    const tokenOfPublish = async (env: string | undefined) => {
      vi.clearAllMocks()
      process.exitCode = undefined
      vi.stubEnv('NPM_TOKEN', '')
      if (env !== undefined) {
        fs.outputFileSync(envFile, env)
      }
      fs.outputJsonSync(upath.join(root, '.dist/libs/a/package.json'), { name: '@fix/a', version: '2.0.0' })
      try {
        await publishAction(['a'], { dryRun: true }, { logger })
      } finally {
        vi.unstubAllEnvs()
        fs.removeSync(envFile)
      }
      const npm = vi.mocked(runRepoProgram).mock.calls.find(([command]) => command === 'npm')
      return npm?.[2]?.env?.NPM_TOKEN
    }

    it('should take the value of its line, without the quotes around it', async () => {
      expect(await tokenOfPublish('OTHER=1\nNPM_TOKEN=fake-plain\n')).toBe('fake-plain')
      expect(await tokenOfPublish('NPM_TOKEN="fake-double"\n')).toBe('fake-double')
      expect(await tokenOfPublish("NPM_TOKEN='fake-single'\r\n")).toBe('fake-single')
    })

    it('should take the last of two lines for it', async () => {
      expect(await tokenOfPublish('NPM_TOKEN=fake-first\nNPM_TOKEN=fake-last\n')).toBe('fake-last')
    })

    it('should publish nothing, and say so, when the file or the key is not there, or the value is empty', async () => {
      for (const env of [undefined, 'OTHER=1\n', 'NPM_TOKEN=\n']) {
        expect(await tokenOfPublish(env)).toBeUndefined()
        expect(vi.mocked(logger.error).mock.calls.flat().join('\n')).toContain(
          `NPM_TOKEN is not set and was not found in ${envFile}`
        )
        expect(process.exitCode).toBe(1)
      }
    })
  })

  it('should not publish a build that depends on a workspace that is private, which npm does not have', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fs.outputJsonSync(upath.join(root, 'libs/held/package.json'), { name: '@fix/held', private: true })
    fs.outputJsonSync(upath.join(root, '.dist/libs/a/package.json'), {
      name: '@fix/a',
      version: '2.0.0',
      dependencies: { '@fix/held': '^1.0.0' },
    })
    await publishAction(['a'], {}, { logger })
    fs.removeSync(upath.join(root, 'libs/held'))
    expect(errors()).toContain(
      '@fix/a@2.0.0 depends on what is private, and so not on npm: @fix/held. @fix/a could not be installed. Take "private" out of the package.json of each so that it is published too, or take the dependency out.'
    )
    expect(runRepoProgram).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
  })

  it('should leave a build alone that npm already has, also when it depends on a workspace that is private', async () => {
    fs.outputJsonSync(upath.join(root, 'libs/held/package.json'), { name: '@fix/held', private: true })
    fs.outputJsonSync(upath.join(root, '.dist/libs/a/package.json'), {
      name: '@fix/a',
      version: '1.0.0',
      dependencies: { '@fix/held': '^1.0.0' },
    })
    vi.mocked(getPublishedVersion).mockResolvedValue('1.0.0')
    await publishAction(['a'], {}, { logger })
    fs.removeSync(upath.join(root, 'libs/held'))
    expect(logger.log).toHaveBeenCalledWith('already on npm (1): @fix/a')
    expect(process.exitCode).toBeUndefined()
  })

  it("should not take a build that is left in the workspace's own dist folder, and say to build first", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fs.outputJsonSync(upath.join(root, 'libs/a/dist/package.json'), { name: '@fix/a', version: '2.0.0' })
    await publishAction(['a'], {}, { logger })
    expect(errors()).toContain('.dist/libs/a/package.json is not there: build it first')
    expect(getPublishedVersion).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
  })
})
