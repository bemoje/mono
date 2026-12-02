// The tools of the repo that devkit runs, each as a command of its own: `devkit <command> [words...]`. Every word after
// the command's name goes to the tool as it is. The defaults go before them, and a default is left out when the words
// name that option themselves (`mergeToolArgs`). This is the one place where the settings of the repo for each tool
// are written.
//
// A tool added here is also named in two other places, and the types ask for both: its raw command in rawCommands.ts
// (`RAW_COMMANDS`), which runs it, and its command in cli.ts, which gives it its help and its alias.

/** A tool that devkit runs with the settings of the repo. */
export interface Tool {
  /** The package whose bin runs the tool, with node. None: node itself runs it. */
  package?: string
  /** The bin of the package. Defaults to the package name. */
  bin?: string
  /** The default arguments: a word that does not start with `-` is the value of the option before it. */
  defaults: string[]
  /** Other names of an option of the defaults: one of them in the words given leaves that default out. */
  aliases?: Record<string, string[]>
  /** Options of the defaults that may be given more than once: the words given never leave one out. */
  repeatable?: string[]
  /** The words are read for options only up to the first that is not one: the rest belongs to the script it runs. */
  optionsEndAtPositional?: boolean
}

const PRETTIER_CACHE = [
  '--cache',
  '--cache-location',
  '.cache/prettier/.prettier-cache',
  '--cache-strategy',
  'content',
]
const ESLINT_CACHE = ['--cache', '--cache-location', '.cache/eslint/.eslintcache', '--cache-strategy', 'content']

export const TOOLS = {
  'knip': { package: 'knip', defaults: ['--config', 'knip.jsonc', '--cache', '--cache-location', '.cache/knip'] },
  'check-prettier': { package: 'prettier', defaults: [...PRETTIER_CACHE, '--check', '--ignore-unknown'] },
  'fix-prettier': {
    package: 'prettier',
    defaults: [...PRETTIER_CACHE, '--write', '--ignore-unknown', '--list-different'],
  },
  // Checking is eslint without --fix
  'check-eslint': { package: 'eslint', defaults: ESLINT_CACHE },
  'fix-eslint': { package: 'eslint', defaults: [...ESLINT_CACHE, '--fix'] },
  'vitest': { package: 'vitest', defaults: ['--cache'] },
  'typecheck': {
    package: 'typescript',
    bin: 'tsc',
    defaults: ['-p', 'tsconfig.json', '--noEmit'],
    aliases: { '-p': ['--project'] },
  },
  // Runs a TypeScript file: `devkit ts <file> [its arguments...]`. devkit cannot start itself through this command, so
  // the `dk` script of the root package.json names the same node flags: a change here belongs there too.
  'ts': {
    defaults: ['--env-file-if-exists=.env', '--import', 'tsx', '--import', './scripts/enablePrettyStackTrace.ts'],
    repeatable: ['--import'],
    optionsEndAtPositional: true,
  },
} satisfies Record<string, Tool>

/** The name of a tool command. */
export type ToolName = keyof typeof TOOLS

/** What a tool command runs, as its help describes it: the tool and its defaults. */
export function describeTool(name: ToolName): string {
  const tool: Tool = TOOLS[name]
  const runs = tool.package ? (tool.bin ?? tool.package) : 'node'
  return `Run ${runs} with: ${tool.defaults.join(' ')}`
}
