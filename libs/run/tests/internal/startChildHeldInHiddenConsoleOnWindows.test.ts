import { afterEach } from 'vitest'
import { argumentsThatHoldChildInHiddenConsole } from '../../src/internal/argumentsThatHoldChildInHiddenConsole'
import { beforeEach } from 'vitest'
import { ChildProcess } from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { startChildHeldInHiddenConsoleOnWindows } from '../../src/internal/startChildHeldInHiddenConsoleOnWindows'
import { vi } from 'vitest'

const prototype = ChildProcess.prototype as unknown as { spawn: (options: object) => number }
const { execPath } = process
const realSpawn = prototype.spawn

describe(startChildHeldInHiddenConsoleOnWindows.name, () => {
  const spawn = vi.fn(() => {
    return 0
  })
  beforeEach(() => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    process.execPath = 'C:\\node.exe'
    prototype.spawn = spawn
  })
  afterEach(() => {
    process.execPath = execPath
    prototype.spawn = realSpawn
    vi.restoreAllMocks()
    spawn.mockClear()
  })

  const spawnOptions = {
    file: 'C:\\git.exe',
    args: ['git', 'a b'],
    envPairs: ['A=NODE_B', 'NODE_OPTIONS=--inspect', 'node_debug=x'],
    stdio: ['ignore', 'pipe', 5],
    detached: true,
    windowsVerbatimArguments: true,
  }
  const start = (options: object) => {
    return startChildHeldInHiddenConsoleOnWindows(options, () => {
      return new (ChildProcess as unknown as new () => typeof prototype)().spawn(spawnOptions)
    })
  }

  it('should start by node a detached child, with its streams, and no NODE_ variable for that node', () => {
    expect(start({ detached: true })).toBe(0)
    expect(spawn).toHaveBeenCalledExactlyOnceWith({
      ...spawnOptions,
      file: 'C:\\node.exe',
      args: [
        'C:\\node.exe',
        ...argumentsThatHoldChildInHiddenConsole(['git', 'a b'], {
          file: 'C:\\git.exe',
          windowsVerbatimArguments: true,
          stdio: ['ignore', 1, 2],
        }),
      ],
      envPairs: ['A=NODE_B', 'BEMOJE_RUN_HELD_NODE_OPTIONS=--inspect', 'BEMOJE_RUN_HELD_node_debug=x'],
      windowsVerbatimArguments: false,
    })
  })

  it('should start any other child as it is', () => {
    start({})
    expect(spawn).toHaveBeenCalledExactlyOnceWith(spawnOptions)
  })

  it('should put the spawn of node back, also when the start fails', () => {
    start({ detached: true })
    expect(prototype.spawn).toBe(spawn)
    expect(() => {
      return startChildHeldInHiddenConsoleOnWindows({ detached: true }, () => {
        throw new Error('not started')
      })
    }).toThrow('not started')
    expect(prototype.spawn).toBe(spawn)
  })
})
