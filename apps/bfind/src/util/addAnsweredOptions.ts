import type { Command } from '@bemoje/cli/Command'

/**
 * Adds options that the app no longer has, so that typing one is an error that says what to type in its place. The help
 * and Tab completion leave them out, and a config or a preset cannot have them.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addAnsweredOptions<T extends Command<any, any, any, any>>(
  cmd: T,
  /** The flags of each option, such as `-f` and `--filepath`. */
  flagsOfEach: readonly (readonly string[])[],
  hintFor: (word: string) => string | undefined
): T {
  for (const flags of flagsOfEach) {
    cmd.addOption(`${flags.join(', ')} [words...]` as '--words [words...]', {
      hideFromHelp: true,
      action: ({ argv }) => {
        const typed = argv.map(flagOf).find((flag) => {
          return flags.includes(flag)
        })
        // a short flag that is typed together with others is not an item of
        // argv
        throw new Error(hintFor(typed ?? flags[0]))
      },
    })
  }
  return cmd
}

function flagOf(word: string): string {
  return word.split('=')[0]
}
