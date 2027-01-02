import type { Command } from '@bemoje/cli/Command'
import { RENAMED_INDEX_FLAGS } from '../../RENAMED_INDEX_FLAGS'
import { addAnsweredOptions } from '../../util/addAnsweredOptions'

// Those of before, and the ones of now typed in the wrong case: a flag is read
// by its exact letters
const ANSWERED_FLAGS: Readonly<Record<string, string>> = {
  ...RENAMED_INDEX_FLAGS,
  '--include-path': '--include-PATH',
  '--no-include-path': '--no-include-PATH',
}

/** Adds the options of `bfind index` that are written another way now: each throws what to write, when it is typed. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addRemovedIndexOptions<T extends Command<any, any, any, any>>(cmd: T): T {
  const flagsOfEach = Object.keys(ANSWERED_FLAGS).map((flag) => {
    return [flag]
  })
  return addAnsweredOptions(cmd, flagsOfEach, hintForRemovedIndexOption)
}

/** What to write in place of a flag of `bfind index` that is gone. Nothing for any other word. */
export function hintForRemovedIndexOption(word: string): string | undefined {
  return Object.hasOwn(ANSWERED_FLAGS, word) ? `Write ${ANSWERED_FLAGS[word]} for ${word}.` : undefined
}
