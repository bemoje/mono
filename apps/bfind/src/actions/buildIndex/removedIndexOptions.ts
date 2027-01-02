import type { Command } from '@bemoje/cli/Command'
import { RENAMED_INDEX_FLAGS } from '../../RENAMED_INDEX_FLAGS'
import { addAnsweredOptions } from '../../util/addAnsweredOptions'

// The renamed flags, and the new flags typed in the wrong case: a flag has to
// be typed in the case that it is declared in
const ANSWERED_FLAGS: Readonly<Record<string, string>> = {
  ...RENAMED_INDEX_FLAGS,
  '--include-path': '--include-PATH',
  '--no-include-path': '--no-include-PATH',
}

/** Adds the flags that `bfind index` no longer has. Typing one is an error that says what to type in its place. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addRemovedIndexOptions<T extends Command<any, any, any, any>>(cmd: T): T {
  const flagsOfEach = Object.keys(ANSWERED_FLAGS).map((flag) => {
    return [flag]
  })
  return addAnsweredOptions(cmd, flagsOfEach, hintForRemovedIndexOption)
}

/**
 * Says what to type in place of a flag that `bfind index` no longer has. It is undefined for any other item of a command
 * line.
 */
export function hintForRemovedIndexOption(word: string): string | undefined {
  if (Object.hasOwn(RENAMED_INDEX_FLAGS, word)) {
    return `${word} is gone: write ${RENAMED_INDEX_FLAGS[word]}.`
  }
  return Object.hasOwn(ANSWERED_FLAGS, word) ? `Write ${ANSWERED_FLAGS[word]} for ${word}.` : undefined
}
