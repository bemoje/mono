// @reads tsup.config.base.ts

import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { renderIndexTsOfNewLib } from '../lib/newLibFiles'
import { renderPackageJsonOfNewLib } from '../lib/newLibFiles'
import { renderReadmeOfNewLib } from '../lib/newLibFiles'
import { renderTsconfigJsonOfNewLib } from '../lib/newLibFiles'
import { renderTsupConfigOfNewLib } from '../lib/newLibFiles'
import { spliceReadmeExports } from '../lib/spliceReadmeExports'
import upath from 'upath'

describe('the files of a new lib', () => {
  describe(renderPackageJsonOfNewLib.name, () => {
    it('should be private, ready to be published under its name, and without scripts', () => {
      const packageJson = JSON.parse(renderPackageJsonOfNewLib('@bemoje/new', 'yarn@4.19.0'))
      expect(packageJson).toMatchObject({
        name: '@bemoje/new',
        private: true,
        packageManager: 'yarn@4.19.0',
        publishConfig: { access: 'public' },
        exports: { '.': './src/index.ts' },
      })
      // devkit builds and publishes it from the repo root
      expect(packageJson.scripts).toBeUndefined()
    })

    it('should leave out the package manager of a repo that names none', () => {
      expect(JSON.parse(renderPackageJsonOfNewLib('@bemoje/new', undefined))).not.toHaveProperty('packageManager')
    })
  })

  describe(renderTsupConfigOfNewLib.name, () => {
    it('should spread the base of the repo, which builds ESM only', () => {
      expect(renderTsupConfigOfNewLib()).toBe(
        [
          `import base from '../../tsup.config.base.ts'`,
          `import { defineConfig } from 'tsup'`,
          '',
          '// What this lib builds differently from the base goes after it',
          'export default defineConfig({ ...base })',
          '',
        ].join('\n')
      )
      const base = fs.readFileSync(upath.join(getRepoRootDirpath(), 'tsup.config.base.ts'), 'utf8')
      expect(base).toContain(`  format: ['esm'],\n`)
      expect(base).not.toContain('cjs')
    })
  })

  describe(renderReadmeOfNewLib.name, () => {
    it('should have the name of the lib, and take the exports that the task readme writes into it', () => {
      const readme = renderReadmeOfNewLib('@bemoje/new')
      expect(readme).toMatch(/^# @bemoje\/new\n/)
      expect(spliceReadmeExports(readme, ['- one'], 'README.md')).toContain('\n- one\n')
    })
  })

  describe(renderTsconfigJsonOfNewLib.name, () => {
    it('should extend the tsconfig of the repo', () => {
      expect(JSON.parse(renderTsconfigJsonOfNewLib())).toEqual({ extends: '../../tsconfig.json' })
    })
  })

  describe(renderIndexTsOfNewLib.name, () => {
    it('should be a module, and not an empty file', () => {
      expect(renderIndexTsOfNewLib()).toBe('export {}\n')
    })
  })
})
