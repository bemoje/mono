import { RAW_COMMANDS } from './rawCommands'
import { TOOLS } from './tools'
import type { ToolName } from './tools'
import { describe } from 'vitest'
import { execFileSync } from 'node:child_process'
import { expect } from 'vitest'
import { findRawCommand } from './rawCommands'
import fs from 'node:fs'
import { it } from 'vitest'
import { runToolAction } from './lib/runTool'
import { vi } from 'vitest'

// The tools are not started here: what is tested is which tool a raw command names
vi.mock('./lib/runTool', () => ({ runToolAction: vi.fn() }))

describe(findRawCommand.name, () => {
  it('should give the raw command of a name, when there are words for it', () => {
    expect(findRawCommand('ws', ['string', 'run', 'test'])).toBe(RAW_COMMANDS.ws)
    expect(findRawCommand('check-eslint', ['a.ts'])).toBe(RAW_COMMANDS['check-eslint'])
  })

  it('should give a tool without words too, and a workspace runner not: its usage is shown instead', () => {
    expect(findRawCommand('knip', [])).toBe(RAW_COMMANDS.knip)
    expect(findRawCommand('ws', [])).toBeUndefined()
    expect(findRawCommand('wsp', [])).toBeUndefined()
  })

  it('should give nothing for a name that is not a raw command, or for no name', () => {
    expect(findRawCommand('build-lib', ['string'])).toBeUndefined()
    expect(findRawCommand('toString', ['a'])).toBeUndefined()
    expect(findRawCommand(undefined, [])).toBeUndefined()
  })
})

describe('RAW_COMMANDS', () => {
  // That every tool has a raw command is a matter of the types. That it is the tool of its own name is not.
  it('should run each tool by its own name, with the words as they are', async () => {
    for (const name of Object.keys(TOOLS) as ToolName[]) {
      await RAW_COMMANDS[name].run(['--flag', 'word'])
      expect(runToolAction, name).toHaveBeenLastCalledWith(name, ['--flag', 'word'])
    }
    expect(runToolAction).toHaveBeenCalledTimes(Object.keys(TOOLS).length)
  })
})

describe('a raw command by its alias', () => {
  // devkit as the root `dk` script starts it: a process of its own, so it gets time
  const devkit = (...words: string[]) =>
    execFileSync(process.execPath, ['--import', 'tsx', 'apps/devkit/src/main.ts', ...words], { encoding: 'utf8' })

  it('should hand its words to the tool, as by its name', { timeout: 60_000 }, () => {
    // `--version` after a raw command is the tool's. Taken for an option of devkit, it would be devkit's.
    const prettierVersion = JSON.parse(fs.readFileSync('node_modules/prettier/package.json', 'utf8')).version
    expect(devkit('cp', '--version').trim()).toBe(prettierVersion)
  })
})
