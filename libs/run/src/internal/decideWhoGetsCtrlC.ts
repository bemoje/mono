import type { Options } from 'execa'
import type { RunProgramOptions } from '../types/RunProgramOptions'
import type { SyncOptions } from 'execa'
import { doesChildShareConsoleOnWindows } from './doesChildShareConsoleOnWindows'
import { findWhichStreamsAreInherited } from './findWhichStreamsAreInherited'
import { platform } from './platform'

type CtrlC = NonNullable<RunProgramOptions['ctrlC']>

/**
 * Who gets Ctrl+C of the terminal: the value asked for, checked, or else the default, the same on every system where
 * the options leave it free: `'child'` for a child that reads the terminal, `'both'` for one that only writes to it,
 * `'parent'` for one that does not touch it.
 *
 * What decides it: on Windows Ctrl+C reaches the processes of the console, and a hidden child that inherits no handle
 * has one of its own. Elsewhere it reaches the terminal's foreground process group, which a detached child and
 * `killDescendants: true` take the child out of, `killDescendants: false` keeps it in, and which a synchronous run
 * cannot take it out of; otherwise whether the child gets a group of its own is left to this decision.
 *
 * @throws If the value asked for cannot be kept with these options on this system.
 */
export function decideWhoGetsCtrlC(
  asked: CtrlC | undefined,
  options: Options | SyncOptions,
  { isSync }: { isSync: boolean }
): CtrlC {
  const inherited = findWhichStreamsAreInherited(options)
  const place = placeOfChild(options, { isSync })
  if (asked === undefined) {
    return decideByDefault(place, inherited)
  }
  const reason =
    asked === 'parent'
      ? whyChildCannotBeLeftOut(place, { readsTerminal: inherited.input, isSync })
      : whyChildCannotGetIt(place)
  if (reason) {
    throw new Error(`ctrlC: '${asked}' cannot be kept: ${reason}.`)
  }
  return asked
}

function decideByDefault(place: Place, inherited: { input: boolean; output: boolean }): CtrlC {
  if (place === 'apart') {
    return 'parent'
  }
  if (inherited.input) {
    return 'child'
  }
  return inherited.output || place === 'together' ? 'both' : 'parent'
}

function whyChildCannotBeLeftOut(
  place: Place,
  { readsTerminal, isSync }: { readsTerminal: boolean; isSync: boolean }
): string | undefined {
  if (place === 'together') {
    return isSync
      ? `${WHY_TOGETHER.sync}${platform.isWindows() ? ', on Windows in its console' : ''}`
      : WHY_TOGETHER[platform.isWindows() ? 'windows' : 'killDescendants']
  }
  if (place === 'free' && readsTerminal) {
    return 'a child that reads the terminal from a process group of its own is stopped (SIGTTIN)'
  }
  return undefined
}

function whyChildCannotGetIt(place: Place): string | undefined {
  return place === 'apart' ? WHY_APART[platform.isWindows() ? 'windows' : 'elsewhere'] : undefined
}

const WHY_TOGETHER = {
  windows: 'on Windows a child that inherits a stream of this process or is not hidden is in its console',
  sync: 'a synchronous run starts the child in the process group of this process',
  killDescendants: 'killDescendants: false keeps the child in the process group of this process',
} as const

const WHY_APART = {
  windows: 'on Windows a detached child is not in the console of this process',
  elsewhere: 'the child is in a process group of its own (detached, or killDescendants: true)',
} as const

// Of a child and Ctrl+C of the terminal: apart from it, together with this
// process, or free to be either
type Place = 'apart' | 'together' | 'free'

function placeOfChild(options: Options | SyncOptions, { isSync }: { isSync: boolean }): Place {
  if (platform.isWindows()) {
    return doesChildShareConsoleOnWindows(options) ? 'together' : 'apart'
  }
  if (isSync || options.killDescendants === false) {
    return 'together'
  }
  return ('detached' in options && options.detached) || options.killDescendants === true ? 'apart' : 'free'
}
