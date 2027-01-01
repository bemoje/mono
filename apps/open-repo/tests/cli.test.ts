import { CONFIG_FILEPATH } from '../src/constants'
import { cli } from '../src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { openRepo } from '../src/actions/open/openRepo'
import upath from 'upath'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

vi.mock('../src/actions/open/openRepo')

const DEFAULTS = { ideLaunchCommand: 'code' } as const

describe(cli.name, () => {
  it('should search for the name given to open, and for none when it is left out', async () => {
    await cli.parseArgv(['open', 'mono']).execute()
    expect(openRepo).toHaveBeenLastCalledWith('mono', DEFAULTS, cli.logger)
    await cli.parseArgv(['open']).execute()
    expect(openRepo).toHaveBeenLastCalledWith(undefined, DEFAULTS, cli.logger)
  })

  it('should have Tab complete it by both its names', () => {
    const { candidates, script } = cli.plugins.completion
    expect(
      candidates(['']).map(({ text }) => {
        return text
      })
    ).toEqual(['completion', 'config', 'open'])
    for (const words of [['--repo'], ['mono', '--repo'], ['open', '--repo']]) {
      expect(candidates(words), words.join(' ')).toMatchObject([{ text: '--repo-globs' }])
    }
    expect(script('bash')).toMatch(/ -- 'open-repo' 'orepo'$/)
    expect(script('powershell')).toContain("-CommandName 'open-repo', 'orepo' ")
  })

  it('should search where no command is named, also by what an option takes', async () => {
    await cli.parseArgv(['mono']).execute()
    expect(openRepo).toHaveBeenLastCalledWith('mono', DEFAULTS, cli.logger)
    await cli.parseArgv([]).execute()
    expect(openRepo).toHaveBeenLastCalledWith(undefined, DEFAULTS, cli.logger)
    await cli.parseArgv(['--', 'config']).execute()
    expect(openRepo).toHaveBeenLastCalledWith('config', DEFAULTS, cli.logger)
    await cli.parseArgv(['--ide-launch-command', 'config', 'mono']).execute()
    expect(openRepo).toHaveBeenLastCalledWith('mono', { ideLaunchCommand: 'config' }, cli.logger)
  })

  it('should open by the options given', async () => {
    await cli.parseArgv(['open', '--repo-globs', 'a/*', 'b/*', '--ide-launch-command', 'vim -n']).execute()
    const given = { repoGlobs: ['a/*', 'b/*'], ideLaunchCommand: 'vim -n' }
    expect(openRepo).toHaveBeenLastCalledWith(undefined, given, cli.logger)
  })

  it.each([
    [
      'the defaults of the config',
      { defaults: { 'open-repo open': { repoGlobs: ['~/x'], ideLaunchCommand: 'vim' } } },
    ],
    ['a config of before', { repoGlobs: ['~/x'], ideLaunchCommand: 'vim' }],
  ])('should open by what %s says', async (_what, content) => {
    fs.mkdirSync(upath.dirname(CONFIG_FILEPATH), { recursive: true })
    fs.writeFileSync(CONFIG_FILEPATH, JSON.stringify(content))
    // the config is read once, as it is first read
    vi.resetModules()
    const { cli: fresh } = await import('../src/cli')
    const { openRepo: opened } = await import('../src/actions/open/openRepo')
    await fresh.parseArgv(['open']).execute()
    const said = { repoGlobs: ['~/x'], ideLaunchCommand: 'vim' }
    expect(opened).toHaveBeenLastCalledWith(undefined, said, fresh.logger)
  })
})
