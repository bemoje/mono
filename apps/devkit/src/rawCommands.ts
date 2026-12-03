/** A command that hands every word after its name on as it is: devkit does not parse them. */
export interface RawCommand {
  run: (words: string[]) => Promise<void>
}

/** The name of a raw command: a workspace runner. */
export type RawCommandName = 'ws' | 'wsp' | 'wss'

/**
 * The commands that devkit does not parse: the workspace runners (`yarn ws string run test`), whose words go to the
 * package manager of the repo, so that an option meant for it is not taken for one of devkit's. They are run before the command line of devkit is
 * loaded at all.
 *
 * Each is named here, and has its help in cli.ts: a raw command without its help is a type error there.
 */
export const RAW_COMMANDS: Record<RawCommandName, RawCommand> = {
  ws: {
    run: async (words) => (await import('./commands/ws')).wsAction(words),
  },
  wsp: {
    run: async (words) => (await import('./commands/ws')).wsForeachAction('wsp', words, true),
  },
  wss: {
    run: async (words) => (await import('./commands/ws')).wsForeachAction('wss', words, false),
  },
}

/**
 * The raw command to run for a command name and the words after it, if the name is one. Without words it is not run:
 * devkit shows the usage of the command instead.
 */
export function findRawCommand(name: string | undefined, words: string[]): RawCommand | undefined {
  return name !== undefined && words.length && Object.hasOwn(RAW_COMMANDS, name)
    ? RAW_COMMANDS[name as RawCommandName]
    : undefined
}

/**
 * The action of a raw command in cli.ts, which it reaches only without words, or outside a repo: it shows its usage.
 */
export function rawUsage(name: RawCommandName) {
  return async () => await RAW_COMMANDS[name].run([])
}
