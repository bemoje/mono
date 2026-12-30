import type { CommandLine } from './createCommandLine'

/** The command line as it is shown to the user, where the name of the script can be highlighted. */
export function formatCommandLine(
  { program, args }: CommandLine,
  highlightScript: (script: string) => string = (script) => {
    return script
  }
): string {
  const [run, script, ...rest] = args.map(quoteWhereNeeded)
  return [program, run!, highlightScript(script!), ...rest].join(' ')
}

function quoteWhereNeeded(word: string): string {
  if (/^[\w@+=:,./\\-]+$/.test(word)) {
    return word
  }
  return word.includes("'") ? JSON.stringify(word) : `'${word}'`
}
