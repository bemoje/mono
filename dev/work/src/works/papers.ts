/**
 * The papers of a work or a task: the paths they may be at, a work's spec, design and plan among them. Which path is a
 * paper and its text: ./paperJudging.ts.
 */
import type { Work } from './works'
import type { WorkOrTask } from './workOrTask'
import fs from 'node:fs'
import path from 'node:path'
import { SPEC_FILE_NAME } from './workNames'

/** A paper of a work or a task that is not hidden. */
export type Paper = {
  readonly name: string
  /** From the main checkout. */
  readonly path: string
  /** None when it cannot be read: too large, not text, not there. */
  readonly text?: string
  /** Why its text is not given: `is not text`; none when it is. */
  readonly unreadable?: string
  /** None when it is not there. */
  readonly bytes?: number
}

/** The files under the folder of a work or task, from the main checkout with `/`, the newest name first; none when it is not there. */
export function paperPathsOf(mainCheckout: string, item: WorkOrTask): string[] {
  const dirpath = path.join(mainCheckout, item.folder)
  if (!fs.existsSync(dirpath)) {
    return []
  }
  return fs
    .readdirSync(dirpath, { recursive: true, withFileTypes: true })
    .filter((entry) => {
      return entry.isFile()
    })
    .map((entry) => {
      return path.relative(mainCheckout, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/')
    })
    .sort((a, b) => {
      return path.basename(b).localeCompare(path.basename(a))
    })
}

/**
 * A work's design and plan: the newest `*-design.md` / `*-plan.md` of `paths`.
 *
 * @param paths - Newest first, as `paperPathsOf` gives them.
 */
export function designAndPlanOf(paths: readonly string[]): { readonly design?: string; readonly plan?: string } {
  const newestOfKind = (kind: 'design' | 'plan') => {
    return paths.find((file) => {
      return new RegExp(`(?:^|-)${kind}\\.md$`, 'i').test(path.basename(file))
    })
  }
  const design = newestOfKind('design')
  const plan = newestOfKind('plan')
  return { ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}

/** The path of a work's spec among `paths`; none when it is not among them. */
export function specOf(work: Work, paths: readonly string[]): string | undefined {
  const spec = `${work.folder}/${SPEC_FILE_NAME}`
  return paths.includes(spec) ? spec : undefined
}
