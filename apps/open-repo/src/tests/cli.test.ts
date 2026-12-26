import { cli } from '../cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { openRepo } from '../actions/open/openRepo'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

vi.mock('../actions/open/openRepo')

describe(cli.name, () => {
  it('should search for the name given to open, and for none when it is left out', async () => {
    await cli.parseArgv(['open', 'mono']).execute()
    expect(openRepo).toHaveBeenLastCalledWith('mono', cli.logger)
    await cli.parseArgv(['open']).execute()
    expect(openRepo).toHaveBeenLastCalledWith(undefined, cli.logger)
  })
})
