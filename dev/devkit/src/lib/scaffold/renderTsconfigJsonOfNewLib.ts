import repo from '../../../../../repo.config.ts'
import { renderJson } from './renderJson'

/** The compiler config of a new lib. */
export function renderTsconfigJsonOfNewLib(): string {
  return renderJson({ extends: `../../${repo.paths.tsconfig}` })
}
