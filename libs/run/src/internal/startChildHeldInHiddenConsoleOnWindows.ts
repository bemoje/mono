import { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import { PREFIX_OF_HELD_VARIABLE } from './PREFIX_OF_HELD_VARIABLE'
import { argumentsThatHoldChildInHiddenConsole } from './argumentsThatHoldChildInHiddenConsole'
import { isHeldInHiddenConsoleOnWindows } from './isHeldInHiddenConsoleOnWindows'

// What node's spawn of a child process takes, which its types leave out
type SpawnOptions = {
  file: string
  args: string[]
  envPairs: string[]
  stdio: readonly unknown[]
  // eslint-disable-next-line bemoje/boolean-option-off-by-default -- node's own word, always given
  windowsVerbatimArguments: boolean
}
type Spawn = (this: ChildProcess, options: SpawnOptions) => number
const prototype = ChildProcess.prototype as unknown as { spawn: Spawn }

/**
 * Starts the child by `startChild`, an execa call, so that a detached one has a hidden console on Windows. Node
 * starts a detached child with no console, and then every console program that it starts opens a window; one that is
 * not detached ends with this process, by node's job. So the detached child is a node that starts the one asked for,
 * hidden, and lives as long as it: the process id is of that node, and ending it ends both.
 *
 * execa works out the command line while it starts the child, so node's spawn is swapped only for the start.
 */
export function startChildHeldInHiddenConsoleOnWindows<Subprocess>(
  options: Options,
  startChild: () => Subprocess
): Subprocess {
  if (!isHeldInHiddenConsoleOnWindows(options)) {
    return startChild()
  }
  const realSpawn = prototype.spawn
  prototype.spawn = function (spawnOptions) {
    return realSpawn.call(this, holdInHiddenConsole(spawnOptions))
  }
  try {
    return startChild()
  } finally {
    prototype.spawn = realSpawn
  }
}

function holdInHiddenConsole(spawnOptions: SpawnOptions): SpawnOptions {
  const { file, args, envPairs, stdio, windowsVerbatimArguments } = spawnOptions
  const holdingArguments = argumentsThatHoldChildInHiddenConsole(args, {
    file,
    windowsVerbatimArguments,
    stdio: stdio.map((value, fd) => {
      return value === 'ignore' ? value : fd
    }),
  })
  return {
    ...spawnOptions,
    file: process.execPath,
    args: [process.execPath, ...holdingArguments],
    envPairs: envPairs.map((pair) => {
      return pair.replace(/^(?=NODE_)/i, PREFIX_OF_HELD_VARIABLE)
    }),
    windowsVerbatimArguments: false,
  }
}
