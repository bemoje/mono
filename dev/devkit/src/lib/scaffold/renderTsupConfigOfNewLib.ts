import repo from '../../../../../repo.config.ts'
import { renderLines } from './renderLines'

/** The bundler config of a new lib: it spreads the base that every lib of the repo does. */
export function renderTsupConfigOfNewLib(): string {
  return renderLines([
    `import base from '../../${repo.paths.tsupBase}'`,
    `import { defineConfig } from 'tsup'`,
    '',
    '// What this lib builds differently from the base goes after it',
    'export default defineConfig({ ...base })',
  ])
}
