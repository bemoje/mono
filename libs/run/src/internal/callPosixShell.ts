import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { findBashOfGitForWindows } from './findBashOfGitForWindows'
import { platform } from './platform'

const STRICT_FLAGS = { bash: ['-e', '-o', 'pipefail'], sh: ['-e'] } as const

/**
 * The execa call that runs bash or sh code, strict, or a file, after the flags of its shebang, with `args` as its
 * positional parameters.
 *
 * On Windows the shell is Git's, and `args` go by environment variables that the code moves to `"$@"` first: an msys
 * program reads its command line by rules of its own (a `'` quotes, a `*` or `{}` is expanded), which node's quoting
 * does not follow. The code itself is safe there: with the line that moves them, `set --` even for none, it holds a
 * space, so node quotes it whole. msys starts each program by a process that exits at once, so what the code starts
 * is orphaned.
 */
export function callPosixShell<OptionsType extends Options | SyncOptions>(
  name: 'bash' | 'sh',
  script: { code: string } | { file: string; flags?: readonly string[] },
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType; orphansWhatItStarts?: boolean } {
  const fileWithItsArguments = 'file' in script ? [...(script.flags ?? []), script.file, ...args] : []
  if (!platform.isWindows()) {
    const fileArguments =
      'code' in script ? [...STRICT_FLAGS[name], '-c', script.code, name, ...args] : fileWithItsArguments
    return { file: name, fileArguments, options }
  }
  // A file runs as Git's bash runs it: by bash, whose arguments are the flags,
  // the file and then those of the caller
  const [code, flags, parameters] =
    'code' in script ? [script.code, STRICT_FLAGS[name], args] : ['exec "$BASH" "$@"', [], fileWithItsArguments]
  const names = parameters.map((_, index) => {
    return `BEMOJE_RUN_ARG_${index + 1}`
  })
  const unset = names.length > 0 ? `; unset ${names.join(' ')}` : ''
  const moveToParameters = `set --${names
    .map((variable) => {
      return ` "$${variable}"`
    })
    .join('')}${unset}`
  return {
    file: findBashOfGitForWindows(name, options),
    fileArguments: [...flags, '-c', `${moveToParameters}\n${code}`, name],
    options: {
      ...options,
      env: {
        ...options.env,
        ...Object.fromEntries(
          names.map((variable, index) => {
            return [variable, parameters[index]]
          })
        ),
      },
    },
    orphansWhatItStarts: true,
  }
}
