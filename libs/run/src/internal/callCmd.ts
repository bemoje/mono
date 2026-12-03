import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import doesChildShareConsoleOnWindows from './doesChildShareConsoleOnWindows'
import platform from './platform'

/** The longest command line that cmd.exe runs. */
const LONGEST_LINE_OF_CMD = 8191

/**
 * The execa call that runs cmd.exe code, as cmd.exe runs a command line. The code goes by an environment variable
 * that an outer cmd.exe hands, by delayed expansion, to the one that runs it: it is not parsed twice, and the outer one
 * first sets the code page of the child's own console to UTF-8, which the inner one takes for its output. Not in a
 * console shared with this process: that would change the code page of the terminal.
 *
 * @throws {Error} If this is not Windows, or the command line of the code is longer than cmd.exe runs.
 * @throws {TypeError} If `args` are given: cmd.exe code has no positional parameters, and `%` has no escape.
 */
export default function callCmd<OptionsType extends Options | SyncOptions>(
  code: string,
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType } {
  if (!platform.isWindows()) {
    throw new Error('cmd code runs on Windows only.')
  }
  if (args.length) {
    throw new TypeError('A cmd target takes no args: put them in its code, or run a .cmd file as a `file` target.')
  }
  const cmd = process.env.ComSpec ?? 'cmd.exe'
  const innerLine = `"${cmd}" /d /v:off /s /c "${code}"`
  if (innerLine.length > LONGEST_LINE_OF_CMD) {
    throw new Error(
      `The cmd code is ${code.length} characters long: cmd.exe runs a command line of ${LONGEST_LINE_OF_CMD} at most.`
    )
  }
  const setUtf8 = doesChildShareConsoleOnWindows(options) ? '' : 'chcp 65001>nul & '
  return {
    file: cmd,
    fileArguments: ['/d', '/v:on', '/s', '/c', `"${setUtf8}"${cmd}" /d /v:off /s /c "!BEMOJE_RUN_CMD!""`],
    options: { ...options, windowsVerbatimArguments: true, env: { ...options.env, BEMOJE_RUN_CMD: code } },
  }
}
