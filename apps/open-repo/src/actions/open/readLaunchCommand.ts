import stringArgv from 'string-argv'

/** The program and the arguments of a command as it is typed: quotes keep a path with spaces as one word. */
export function readLaunchCommand(command: string): { program: string; args: string[] } {
  const [program, ...args] = stringArgv(command)
  if (!program) {
    throw new Error('ideLaunchCommand of the config names no program. Set it with "orepo config edit".')
  }
  return { program, args }
}
