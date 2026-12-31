import { isGitFailure } from './isGitFailure'
import { toError } from '@bemoje/fn/toError'
import type { ReadGit } from './readGit'
import type { RunGit } from './runGit'

/** One thing asked of git: its arguments, how what it prints is read, and what stands for an answer it cannot give. */
export type GitQuery<T> = {
  /** None when there is nothing to ask. */
  readonly args?: readonly string[]
  readonly read: (printed: string) => T
  readonly none: T
}

/** Asks git in `cwd`, and waits for it. */
export function answerOf<T>({ args, read, none }: GitQuery<T>, cwd: string, run: RunGit): T {
  if (!args) {
    return none
  }
  try {
    return read(run(args, cwd))
  } catch (error) {
    if (!isGitFailure(error)) {
      throw toError(error)
    }
    return none
  }
}

/** As the one above, while the process does other things. */
export async function awaitedAnswerOf<T>(
  { args, read, none }: GitQuery<T>,
  cwd: string,
  ask: ReadGit
): Promise<T> {
  if (!args) {
    return none
  }
  try {
    return read(await ask(args, cwd))
  } catch (error) {
    if (!isGitFailure(error)) {
      throw toError(error)
    }
    return none
  }
}
