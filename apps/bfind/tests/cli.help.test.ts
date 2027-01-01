import type { Command } from '@bemoje/cli/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return await (await import('./helpers/useTempAppData')).useTempAppData()
})

const platform = vi.hoisted(() => {
  return { isWindows: true }
})

vi.mock('@bemoje/os/isWindows', () => {
  return {
    isWindows: () => {
      return platform.isWindows
    },
  }
})

// loaded here once, which the first test would else wait for
await import('../src/cli')

type AnyCommand = Command<any, any, any, any>

/** The help of a command and of each below it, of the command line as it is made on this platform. */
async function helpOfEveryCommand(isWindows: boolean): Promise<string> {
  platform.isWindows = isWindows
  vi.resetModules()
  const { cli } = await import('../src/cli')
  return helpOf(cli)
}

function helpOf(command: AnyCommand): string {
  const help = command.renderHelp({ noColor: true })
  return [help, ...(Object.values(command.commands) as AnyCommand[]).map(helpOf)].join('\n')
}

describe('the help of every command of bfind', () => {
  it('should be the same on Windows and elsewhere', async () => {
    expect(await helpOfEveryCommand(false)).toBe(await helpOfEveryCommand(true))
  })

  it('should write nothing where bfind keeps its data', async () => {
    await helpOfEveryCommand(true)

    expect(fs.readdirSync(upath.join(appData, '../..'))).toEqual([])
  })
})
