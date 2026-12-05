import platform from './platform'

/** Whether a program is given as a path, not as a name to look for on the PATH: with `/`, on Windows also `\` or `:`. */
export default function isProgramGivenAsPath(program: string): boolean {
  return (platform.isWindows() ? /[\\/:]/ : /\//).test(program)
}
