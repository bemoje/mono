import repo from '../../../repo.config.ts'
import { renderLines } from './internal/renderLines'

/** The tsup.config.ts of a new lib: the base that every lib of the repo spreads (tsup.config.ts). */
export function renderTsupConfigOfNewLib(): string {
  return renderLines([
    `import base from '../../${repo.paths.tsupBase}'`,
    `import { defineConfig } from 'tsup'`,
    '',
    '// What this lib builds differently from the base goes after it',
    'export default defineConfig({ ...base })',
  ])
}
