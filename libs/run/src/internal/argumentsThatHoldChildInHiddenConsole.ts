import { PREFIX_OF_HELD_VARIABLE } from './PREFIX_OF_HELD_VARIABLE'

/**
 * The arguments with which node starts a child in a hidden console, with these `args`, streams and exit code, and
 * ends with it. The child is in node's own job, so it ends too when that node is killed.
 */
export function argumentsThatHoldChildInHiddenConsole(
  /** Of the child, from the name it is started as on. */
  args: readonly string[],
  spawnOptions: {
    file: string
    windowsVerbatimArguments: boolean
    stdio: readonly ('ignore' | number)[]
  }
): string[] {
  const code = [
    `const { file, ...options } = ${JSON.stringify(spawnOptions)}`,
    'const [argv0, ...args] = process.argv.slice(1)',
    `const env = Object.fromEntries(Object.entries(process.env).map(([name, value]) => [name.replace(/^${PREFIX_OF_HELD_VARIABLE}/, ''), value]))`,
    `require('child_process').spawn(file, args, { ...options, argv0, env, windowsHide: true }).on('exit', (code) => process.exit(code))`,
  ].join('\n')
  return ['-e', code, '--', ...args]
}
