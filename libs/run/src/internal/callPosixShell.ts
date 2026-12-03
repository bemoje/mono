import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import findBashOfGitForWindows from './findBashOfGitForWindows'
import platform from './platform'

const STRICT_FLAGS = { bash: ['-e', '-o', 'pipefail'], sh: ['-e'] }

/**
 * The execa call that runs bash or sh code, strict, or a bash file, with `args` as its positional parameters.
 *
 * On Windows the shell is Git's, and `args` go by environment variables that the code moves to `"$@"` first: an msys
 * program reads its command line by rules of its own (a `'` quotes, a `*` or `{}` is expanded), which node's quoting
 * does not follow. The code itself is safe there: with the line that moves them, `set --` even for none, it holds a
 * space, so node quotes it whole. msys starts each program by a process that exits at once: `orphansWhatItStarts`.
 */
export default function callPosixShell<OptionsType extends Options | SyncOptions>(
  name: 'bash' | 'sh',
  script: { code: string } | { file: string },
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType; orphansWhatItStarts?: boolean } {
  if (!platform.isWindows()) {
    const fileArguments =
      'code' in script ? [...STRICT_FLAGS[name], '-c', script.code, name, ...args] : [script.file, ...args]
    return { file: name, fileArguments, options }
  }
  // A file runs as Git's bash runs it: by bash, with the file and `args` as its arguments
  const [code, flags, parameters] =
    'code' in script ? [script.code, STRICT_FLAGS[name], args] : ['exec "$BASH" "$@"', [], [script.file, ...args]]
  const names = parameters.map((_, index) => `BEMOJE_RUN_ARG_${index + 1}`)
  const unset = names.length > 0 ? `; unset ${names.join(' ')}` : ''
  const moveToParameters = `set --${names.map((variable) => ` "$${variable}"`).join('')}${unset}`
  return {
    file: findBashOfGitForWindows(name, options),
    fileArguments: [...flags, '-c', `${moveToParameters}\n${code}`, name],
    options: {
      ...options,
      env: {
        ...options.env,
        ...Object.fromEntries(names.map((variable, index) => [variable, parameters[index]])),
      },
    },
    orphansWhatItStarts: true,
  }
}
