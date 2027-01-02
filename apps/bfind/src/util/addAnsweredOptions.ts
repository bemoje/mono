import type { Command } from '@bemoje/cli/Command'

/**
 * Adds options that are gone and are still answered when one is typed: it throws what to write instead. They are in no
 * help and no completion, and no config or preset holds one.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addAnsweredOptions<T extends Command<any, any, any, any>>(
  cmd: T,
  /** the flags of each option, as `-f` and `--filepath` */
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
        // one given together with other flags is none of the words
        throw new Error(hintFor(typed ?? flags[0]))
      },
    })
  }
  return cmd
}

function flagOf(word: string): string {
  return word.split('=')[0]
}
