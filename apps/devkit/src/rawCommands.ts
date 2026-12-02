import type { ToolName } from './tools'

/** A command that hands every word after its name on as it is: devkit does not parse them. */
export interface RawCommand {
  run: (words: string[]) => Promise<void>
  /** It runs with no words too. Without it, devkit's own help for the command is shown instead. */
  runsWithoutWords: boolean
}

/** The name of a raw command: a workspace runner, the tests with coverage, or a tool of tools.ts. */
export type RawCommandName = 'ws' | 'wsp' | 'wss' | 'test-coverage' | 'test-coverage-watch' | ToolName

/** The raw command of a tool: its words go to the tool, after the defaults of the repo for it (tools.ts). */
function tool(name: ToolName): RawCommand {
  return {
    runsWithoutWords: true,
    run: async (words) => (await import('./lib/runTool')).runToolAction(name, words),
  }
}

/**
 * The commands that devkit does not parse: the workspace runners (`yarn ws string run test`), whose words go to yarn,
 * and the tools (`yarn dk check-eslint --cache-location x a.ts`) and the tests with coverage
 * (`yarn dk test-coverage --reporter=verbose libs/regex`), whose words go to the tool, so that an option meant for
 * them is not taken for one of devkit's. They are run before the command line of devkit is loaded at all.
 *
 * Each is named here, and has its help in cli.ts. The types hold the three places together: a tool of tools.ts
 * without a raw command is a type error here, and a raw command without its help is one in cli.ts.
 */
export const RAW_COMMANDS: Record<RawCommandName, RawCommand> = {
  // workspace runners
  'ws': {
    runsWithoutWords: false,
    run: async (words) => (await import('./commands/ws')).wsAction(words),
  },
  'wsp': {
    runsWithoutWords: false,
    run: async (words) => (await import('./commands/ws')).wsForeachAction('wsp', words, true),
  },
  'wss': {
    runsWithoutWords: false,
    run: async (words) => (await import('./commands/ws')).wsForeachAction('wss', words, false),
  },

  // the tests with coverage: their words go to vitest, after the defaults of such a run
  'test-coverage': {
    runsWithoutWords: true,
    run: async (words) => (await import('./commands/test_coverage')).testCoverageAction('--run', words),
  },
  'test-coverage-watch': {
    runsWithoutWords: true,
    run: async (words) => (await import('./commands/test_coverage')).testCoverageAction('--watch', words),
  },

  // tools
  'knip': tool('knip'),
  'check-prettier': tool('check-prettier'),
  'fix-prettier': tool('fix-prettier'),
  'check-eslint': tool('check-eslint'),
  'fix-eslint': tool('fix-eslint'),
  'vitest': tool('vitest'),
  'typecheck': tool('typecheck'),
  'ts': tool('ts'),
}

/**
 * The raw command to run for a command name and the words after it, if the name is one. Without words only a tool is
 * run: for a workspace runner devkit shows its usage instead.
 */
export function findRawCommand(name: string | undefined, words: string[]): RawCommand | undefined {
  const raw =
    name !== undefined && Object.hasOwn(RAW_COMMANDS, name) ? RAW_COMMANDS[name as RawCommandName] : undefined
  return raw && (words.length || raw.runsWithoutWords) ? raw : undefined
}

/**
 * A raw command reaches its definition here only without words (ws, wsp, wss: its usage) or outside a repo
 */
export function rawUsage(name: RawCommandName) {
  return async () => await RAW_COMMANDS[name].run([])
}
