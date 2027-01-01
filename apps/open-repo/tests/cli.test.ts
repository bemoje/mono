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

const DEFAULTS = { repoGlobs: [], ideLaunchCommand: 'code' } as const

describe(cli.name, () => {
  it('should search for the name given to open, and for none when it is left out', async () => {
    await cli.parseArgv(['open', 'mono']).execute()
    expect(openRepo).toHaveBeenLastCalledWith('mono', DEFAULTS, cli.logger)
    await cli.parseArgv(['open']).execute()
    expect(openRepo).toHaveBeenLastCalledWith(undefined, DEFAULTS, cli.logger)
  })

  it('should open by what the config says', async () => {
    const settings = { repoGlobs: ['~/repos/*'], ideLaunchCommand: 'vim' }
    fs.mkdirSync(upath.dirname(CONFIG_FILEPATH), { recursive: true })
    fs.writeFileSync(CONFIG_FILEPATH, JSON.stringify(settings))
    await cli.parseArgv(['open']).execute()
    expect(openRepo).toHaveBeenLastCalledWith(undefined, settings, cli.logger)
  })
})
