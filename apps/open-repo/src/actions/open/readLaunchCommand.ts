import stringArgv from 'string-argv'

/** The program and the arguments of a command as it is typed: quotes keep a path with spaces as one word. */
export function readLaunchCommand(command: string): { program: string; args: string[] } {
  const [program, ...args] = stringArgv(command)
  if (!program) {
    throw new Error(
      'The --ide-launch-command names no program. Set its default with "orepo config edit": "defaults": { "open-repo open": { "ideLaunchCommand": "code" } }'
    )
  }
  return { program, args }
}
