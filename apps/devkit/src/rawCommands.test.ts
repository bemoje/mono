import { RAW_COMMANDS } from './rawCommands'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findRawCommand } from './rawCommands'
import { it } from 'vitest'
import { rawUsage } from './rawCommands'
import { vi } from 'vitest'
import { wsAction } from './commands/ws'
import { wsForeachAction } from './commands/ws'

// yarn is not started here: what is tested is which runner a raw command names
vi.mock('./commands/ws', () => {
  return { wsAction: vi.fn(), wsForeachAction: vi.fn() }
})

describe(findRawCommand.name, () => {
  it('should give the raw command of a name, when there are words for it', () => {
    expect(findRawCommand('ws', ['string', 'run', 'test'])).toBe(RAW_COMMANDS.ws)
    expect(findRawCommand('wsp', ['string,array', 'run', 'test'])).toBe(RAW_COMMANDS.wsp)
    expect(findRawCommand('wss', ['string'])).toBe(RAW_COMMANDS.wss)
  })

  it('should give nothing without words: the usage of the command is shown instead', () => {
    expect(findRawCommand('ws', [])).toBeUndefined()
    expect(findRawCommand('wsp', [])).toBeUndefined()
    expect(findRawCommand('wss', [])).toBeUndefined()
  })

  it('should give nothing for a name that is not a raw command, or for no name', () => {
    expect(findRawCommand('build-lib', ['string'])).toBeUndefined()
    expect(findRawCommand('toString', ['a'])).toBeUndefined()
    expect(findRawCommand(undefined, [])).toBeUndefined()
  })

  it('should give nothing for a tool: a tool is started by its task, a command of devkit that parses its words', () => {
    for (const name of ['knip', 'eslint-check', 'prettier-fix', 'vitest', 'typecheck', 'ts', 'test-coverage']) {
      expect(findRawCommand(name, ['a.ts']), name).toBeUndefined()
    }
  })
})

describe('RAW_COMMANDS', () => {
  it('should run each workspace runner with the words as they are', async () => {
    await RAW_COMMANDS.ws.run(['string', 'run', '--flag'])
    expect(wsAction).toHaveBeenLastCalledWith(['string', 'run', '--flag'])
    await RAW_COMMANDS.wsp.run(['string,array', 'run', '--flag'])
    expect(wsForeachAction).toHaveBeenLastCalledWith('wsp', ['string,array', 'run', '--flag'], true)
    await RAW_COMMANDS.wss.run(['string,array', 'run', '--flag'])
    expect(wsForeachAction).toHaveBeenLastCalledWith('wss', ['string,array', 'run', '--flag'], false)
  })
})

describe(rawUsage.name, () => {
  it('should run the command without words, which shows its usage', async () => {
    await rawUsage('ws')()
    expect(wsAction).toHaveBeenLastCalledWith([])
  })
})
