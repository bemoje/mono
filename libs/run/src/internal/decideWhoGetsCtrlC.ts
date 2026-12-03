import type { Options } from 'execa'
import type { RunOptions } from '../types/RunOptions'
import type { SyncOptions } from 'execa'
import doesChildShareConsoleOnWindows from './doesChildShareConsoleOnWindows'
import findWhichStandardStreamsAreInherited from './findWhichStandardStreamsAreInherited'
import platform from './platform'

type CtrlC = NonNullable<RunOptions['ctrlC']>

/**
 * Who gets Ctrl+C of the terminal: the value asked for, checked, or else the default, the same on every system where
 * the options leave it free: `'child'` for a child that reads the terminal, `'both'` for one that only writes to it,
 * `'parent'` for one that does not touch it.
 *
 * What decides it: on Windows Ctrl+C reaches the processes of the console, and a hidden child that inherits no
 * standard stream has one of its own. Elsewhere it reaches the terminal's foreground process group, which `detached`
 * and `killDescendants: true` take the child out of, `killDescendants: false` keeps it in, and which `runSync` cannot
 * take it out of; otherwise it is left to this decision (`endWholeTreeByDefault`).
 *
 * @throws {Error} If the value asked for cannot be kept with these options on this system.
 */
export default function decideWhoGetsCtrlC(
  asked: CtrlC | undefined,
  options: Options | SyncOptions,
  isSync: boolean
): CtrlC {
  const inherited = findWhichStandardStreamsAreInherited(options)
  const place = placeOfChild(options, isSync)
  if (asked === undefined) {
    return place === 'apart'
      ? 'parent'
      : inherited.input
        ? 'child'
        : inherited.output || place === 'together'
          ? 'both'
          : 'parent'
  }
  const reason =
    asked === 'parent'
      ? place === 'together'
        ? WHY_TOGETHER[platform.isWindows() ? 'windows' : isSync ? 'sync' : 'killDescendants']
        : place === 'free' && inherited.input
          ? 'a child that reads the terminal from a process group of its own is stopped (SIGTTIN)'
          : undefined
      : place === 'apart'
        ? WHY_APART[platform.isWindows() ? 'windows' : 'elsewhere']
        : undefined
  if (reason) {
    throw new Error(`ctrlC: '${asked}' cannot be kept: ${reason}.`)
  }
  return asked
}

const WHY_TOGETHER = {
  windows: 'on Windows a child that inherits a standard stream or is not hidden is in the console of this process',
  sync: 'runSync cannot start a child in a process group of its own',
  killDescendants: 'killDescendants: false keeps the child in the process group of this process',
}

const WHY_APART = {
  windows:
    'on Windows a hidden child that inherits no standard stream, or a detached one, has no console of this process',
  elsewhere: 'the child is in a process group of its own (detached, or killDescendants: true)',
}

/** Whether the child is apart from Ctrl+C of the terminal, together with this process, or free to be either. */
function placeOfChild(options: Options | SyncOptions, isSync: boolean): 'apart' | 'together' | 'free' {
  if (platform.isWindows()) {
    return doesChildShareConsoleOnWindows(options) ? 'together' : 'apart'
  }
  if (isSync || options.killDescendants === false) {
    return 'together'
  }
  return ('detached' in options && options.detached) || options.killDescendants === true ? 'apart' : 'free'
}
