import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { argumentsThatHoldChildInHiddenConsole } from './argumentsThatHoldChildInHiddenConsole'
import { isHeldInHiddenConsoleOnWindows } from './isHeldInHiddenConsoleOnWindows'
import { platform } from './platform'

const LONGEST_LINE = { ofProcess: 32_767, ofCmd: 8191 } as const

/**
 * Throws, on Windows, when the command line of a call is longer than it can be, before it is started: Windows fails
 * it with ENAMETOOLONG, and cmd.exe, which execa starts a .cmd or .bat file by, with exit code 1. The length is
 * counted as node and execa quote the arguments, for a child that is held in a hidden console with what holds it.
 *
 * @throws If the command line is too long.
 */
export function throwWhenCommandLineIsTooLongForWindows(
  /** Its full path: the one execa starts for the call. */
  program: string,
  call: { file: string; fileArguments: readonly string[]; options: Options | SyncOptions }
): void {
  const { options } = call
  if (!platform.isWindows() || options.shell || options.windowsVerbatimArguments) {
    return
  }
  const args = options.node
    ? [...(options.nodeOptions ?? process.execArgv), call.file, ...call.fileArguments]
    : call.fileArguments
  const isRunByCmd = /\.(cmd|bat)$/i.test(program)
  const length = isRunByCmd
    ? `${process.env.ComSpec ?? 'cmd.exe'} /q /d /e:on /v:off /s /c ""`.length +
      [program.replaceAll(/[()\][%!^"`<>&|;, *?]/g, '^$&'), ...args.map(escapeArgumentAsExecaDoesForCmd)].join(' ')
        .length
    : withWhatHoldsIt([program, ...args], options)
        .map(quoteArgumentAsNodeDoesOnWindows)
        .join(' ').length
  const longest = isRunByCmd ? LONGEST_LINE.ofCmd : LONGEST_LINE.ofProcess
  if (length > longest) {
    const by = isRunByCmd ? 'cmd.exe runs one' : 'Windows starts a process with one'
    throw new Error(`The command line of ${program} is ${length} characters long: ${by} of ${longest} at most.`)
  }
}

// The longest the line can be: with no stream given to the child
function withWhatHoldsIt(line: readonly string[], options: Options | SyncOptions): readonly string[] {
  if (!isHeldInHiddenConsoleOnWindows(options)) {
    return line
  }
  const stdio = ['ignore', 'ignore', 'ignore'] as const
  const spawnOptions = { file: line[0], windowsVerbatimArguments: false, stdio }
  return [process.execPath, ...argumentsThatHoldChildInHiddenConsole(line, spawnOptions)]
}

// As libuv quotes an argument on Windows, by the rules of the C runtime
function quoteArgumentAsNodeDoesOnWindows(arg: string): string {
  if (arg === '') {
    return '""'
  }
  return /[ \t"]/.test(arg) ? `"${arg.replaceAll(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"` : arg
}

// As execa escapes an argument of a file that cmd.exe runs
function escapeArgumentAsExecaDoesForCmd(arg: string): string {
  if (arg !== '' && !arg.endsWith('\\') && !/[^\w#$*+\-./:?@\\\u{80}-\u{10FFFF}]|\p{Control}/u.test(arg)) {
    return arg
  }
  const escaped = arg
    .replaceAll(/(\\*)("|$)/g, '$1$1$2')
    .replaceAll('"', '""')
    .replaceAll('%', '%%cd:~,%')
  return `"${escaped}"`
}
