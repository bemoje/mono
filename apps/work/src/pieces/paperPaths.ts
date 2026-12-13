import type { RunGit } from '../git/runGit'
import { WORK_DIR } from './workNames'
/**
 * Which file a piece of work may name as its design or its plan. The site shows a paper's text, so a path is no free
 * text: a paper is inside the checkout, and not a file git ignores (`.env` is one), but for the papers under `.work/`.
 */
import path from 'node:path'

/** The exit code of `git check-ignore` for a path that no rule ignores. */
const NOT_IGNORED = 1

/** Whether git ignores a path of the checkout. What git cannot say counts as ignored: the safe side. */
function isIgnoredByGit(main: string, file: string, run: RunGit): boolean {
  try {
    run(['check-ignore', '-q', '--', file], main)
    return true
  } catch (error) {
    return (error as { exitCode?: number }).exitCode !== NOT_IGNORED
  }
}

/**
 * Why a path, from the main checkout, cannot be a paper whose text is shown; nothing when it can. The file need not
 * be there yet.
 */
export function paperProblem(main: string, file: string, run: RunGit): string | undefined {
  const inside = path.relative(main, path.resolve(main, file)).replaceAll('\\', '/')
  if (inside === '' || inside.startsWith('..') || path.isAbsolute(inside)) {
    return `${file} is not a file inside the repository`
  }
  // Git never ignores its own folder, which may hold a remote's credentials
  const isInGitsFolder = inside.split('/').some((part) => {
    return part.toLowerCase() === '.git'
  })
  if (isInGitsFolder) {
    return `${file} is in git's own folder: its text is not shown`
  }
  if (inside.startsWith(`${WORK_DIR}/`)) {
    return undefined
  }
  return isIgnoredByGit(main, inside, run) ? `${file} is ignored by git: its text is not shown` : undefined
}
