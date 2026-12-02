import type { Logger } from '@bemoje/node/createLogger'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import pathe from 'pathe'
import { publishAction } from './publish'
import { runChild } from '@bemoje/monorepo/runChild'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => ({ getRepoRootDirpath: vi.fn() }))
vi.mock('@bemoje/monorepo/getPublishedVersion', () => ({ getPublishedVersion: vi.fn() }))
// `changeset status` finds no changesets, and npm publishes
vi.mock('@bemoje/monorepo/runChild', () => ({
  runChild: vi.fn(async (command: string) =>
    command === 'yarn'
      ? { exitCode: 1, output: 'no changesets were found' }
      : { exitCode: 0, output: '', stdout: '', stderr: '' }
  ),
}))

const root = pathe.normalize(fs.mkdtempSync(pathe.join(os.tmpdir(), 'publish-')))
fs.outputJsonSync(pathe.join(root, 'package.json'), { name: 'fixture', workspaces: ['libs/*'] })
fs.outputJsonSync(pathe.join(root, 'libs/a/package.json'), { name: '@fix/a', version: '2.0.0' })
vi.mocked(getRepoRootDirpath).mockReturnValue(root)

describe(publishAction.name, () => {
  const logger = { log: vi.fn(), error: vi.fn() } as unknown as Logger
  const errors = () => vi.mocked(console.error).mock.calls.flat().map(String).join('\n')
  afterEach(() => {
    vi.clearAllMocks()
    vi.restoreAllMocks()
    process.exitCode = undefined
    fs.removeSync(pathe.join(root, '.dist'))
    fs.removeSync(pathe.join(root, 'libs/a/dist'))
  })
  afterAll(() => fs.removeSync(root))

  it('should publish the finished build in .dist, and run npm there', async () => {
    vi.stubEnv('NPM_TOKEN', 'not-a-real-token')
    fs.outputJsonSync(pathe.join(root, '.dist/libs/a/package.json'), { name: '@fix/a', version: '2.0.0' })
    await publishAction(['a'], { dryRun: true }, { logger })
    vi.unstubAllEnvs()
    expect(getPublishedVersion).toHaveBeenCalledWith('@fix/a', '2.0.0')
    const npm = vi.mocked(runChild).mock.calls.find(([command]) => command === 'npm')
    expect(npm?.[2]?.cwd).toBe(pathe.join(root, '.dist/libs/a'))
    expect(process.exitCode).toBeUndefined()
  })

  it('should take the version of the build in .dist, and leave it alone when npm has it', async () => {
    fs.outputJsonSync(pathe.join(root, '.dist/libs/a/package.json'), { name: '@fix/a', version: '1.0.0' })
    vi.mocked(getPublishedVersion).mockResolvedValue('1.0.0')
    await publishAction(['a'], {}, { logger })
    expect(logger.log).toHaveBeenCalledWith('already on npm (1): @fix/a')
    expect(runChild).not.toHaveBeenCalled()
  })

  it("should not take a build that is left in the workspace's own dist folder, and say to build first", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fs.outputJsonSync(pathe.join(root, 'libs/a/dist/package.json'), { name: '@fix/a', version: '2.0.0' })
    await publishAction(['a'], {}, { logger })
    expect(errors()).toContain('.dist/libs/a/package.json is not there: build it first')
    expect(getPublishedVersion).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
  })
})
