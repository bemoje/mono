import { CONFIG_FILEPATH } from '../src/constants'
import type { Command } from '@bemoje/cli/Command'
import { cli } from '../src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

type AnyCommand = Command<any, any, any, any>

function renderHelpOfEveryCommand(command: AnyCommand): void {
  command.renderHelp()
  for (const sub of Object.values(command.commands) as AnyCommand[]) {
    renderHelpOfEveryCommand(sub)
  }
}

describe('the help of every command of open-repo', () => {
  it('should write nothing where open-repo keeps its data', () => {
    renderHelpOfEveryCommand(cli)

    expect(fs.readdirSync(upath.join(CONFIG_FILEPATH, '../../..'))).toEqual([])
  })
})
