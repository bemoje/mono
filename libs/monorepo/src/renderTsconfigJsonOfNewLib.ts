import repo from '../../../repo.config.ts'
import { renderJson } from './internal/renderJson'

/** The tsconfig.json of a new lib. */
export function renderTsconfigJsonOfNewLib(): string {
  return renderJson({ extends: `../../${repo.paths.tsconfig}` })
}
