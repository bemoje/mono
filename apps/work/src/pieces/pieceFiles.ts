import type { WorkPiece } from './pieces'
import path from 'node:path'

/** A piece's design and plan: the path its event names, else the newest `*-design.md` / `*-plan.md` of `paths`. */
export function designAndPlanOf(
  piece: WorkPiece,
  paths: readonly string[]
): { readonly design?: string; readonly plan?: string } {
  const newest = (kind: 'design' | 'plan') => {
    return paths.find((file) => {
      return new RegExp(`(?:^|-)${kind}\\.md$`, 'i').test(path.basename(file))
    })
  }
  const design = piece.design ?? newest('design')
  const plan = piece.plan ?? newest('plan')
  return { ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}
