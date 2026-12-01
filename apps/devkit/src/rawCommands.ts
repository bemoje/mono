import { TOOLS } from './tools'
import type { ToolName } from './tools'

/** A command that hands every word after its name on as it is: devkit does not parse them. */
export interface RawCommand {
  run: (words: string[]) => Promise<void>
  /** It runs with no words too. Without it, devkit's own help for the command is shown instead. */
  runsWithoutWords: boolean
}

/**
 * The commands that devkit does not parse: the workspace runners (`yarn ws string run test`), whose words go to yarn,
 * and the tools (`yarn dk check-eslint --cache-location x a.ts`), whose words go to the tool, so that an option meant
 * for them is not taken for one of devkit's. They are run before the command line of devkit is loaded at all.
 */
export const RAW_COMMANDS: Record<string, RawCommand> = {
  ws: { runsWithoutWords: false, run: async (words) => (await import('./commands/ws')).wsAction(words) },
  wsp: {
    runsWithoutWords: false,
    run: async (words) => (await import('./commands/ws')).wsForeachAction('wsp', words, true),
  },
  wss: {
    runsWithoutWords: false,
    run: async (words) => (await import('./commands/ws')).wsForeachAction('wss', words, false),
  },
  ...Object.fromEntries(
    Object.keys(TOOLS).map((name): [string, RawCommand] => [
      name,
      {
        runsWithoutWords: true,
        run: async (words) => (await import('./lib/runTool')).runToolAction(name as ToolName, words),
      },
    ])
  ),
}
