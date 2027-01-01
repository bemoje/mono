import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

// loaded here once, which the first test would else wait for
await import('../src/cli')
const { CONFIG_FILEPATH } = await import('../src/constants')

/** open-repo with a config of the defaults of open, which it reads once. */
const openRepoWith = async (open: object = {}) => {
  fs.mkdirSync(upath.dirname(CONFIG_FILEPATH), { recursive: true })
  fs.writeFileSync(CONFIG_FILEPATH, JSON.stringify({ defaults: { 'open-repo open': open } }))
  vi.resetModules()
  return (await import('../src/cli')).cli
}

describe('the environment of open-repo', () => {
  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  it.each([
    ['the developer', {}, undefined, [], 'code'],
    ['the config', { ideLaunchCommand: 'vi' }, undefined, [], 'vi'],
    ['the variable', { ideLaunchCommand: 'vi' }, 'vim', [], 'vim'],
    ['what is typed', { ideLaunchCommand: 'vi' }, 'vim', ['--ide-launch-command', 'zed'], 'zed'],
  ])('should give the value of %s', async (_who, open, variable, typed, expected) => {
    const cli = await openRepoWith(open)
    vi.stubEnv('OPEN_REPO_OPEN_IDE_LAUNCH_COMMAND', variable)

    expect(cli.parseArgv(['open', ...typed]).opts).toMatchObject({ ideLaunchCommand: expected })
  })

  it('should say that a variable that names no program is from the environment', async () => {
    const cli = await openRepoWith()
    vi.stubEnv('OPEN_REPO_OPEN_IDE_LAUNCH_COMMAND', ' ')

    expect(cli.parseArgv(['open']).errors).toEqual([
      expect.stringContaining(
        '--ide-launch-command <command> from environment: The --ide-launch-command names no'
      ),
    ])
  })

  it('should read the globs of a variable as the parts between its commas', async () => {
    const cli = await openRepoWith()
    vi.stubEnv('OPEN_REPO_OPEN_REPO_GLOBS', '~/a/*, ~/b/*,')

    expect(cli.parseArgv(['open']).opts).toMatchObject({ repoGlobs: ['~/a/*', '~/b/*'] })
  })
})
