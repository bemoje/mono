// @reads repo.config.ts tsup.config.base.mjs package.json

import { createFileTemplates } from './files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
import { spliceReadmeExports } from '../../../lib/spliceReadmeExports'
import upath from 'upath'

describe('file templates', async () => {
  const root = getRepoRootDirpath()
  const builtIn = createFileTemplates()
  // What this repo sets in the devkit part of its repo.config.ts
  const configured = (await loadRepoConfig(root)).config.devkit?.templates?.files ?? {}

  it('should render the package.json of a new lib: private, ready to be published under its name, and without scripts', () => {
    const packageJson = JSON.parse(builtIn.packageJson.renderString({ libraryName: '@bemoje/new' }))
    expect(packageJson.publishConfig).toEqual({ access: 'public' })
    expect(packageJson).toMatchObject({ name: '@bemoje/new', private: true })
    // devkit builds and publishes it from the repo root
    expect(packageJson.scripts).toBeUndefined()
  })

  it('should render a tsup config that builds ESM only in the built-in template', () => {
    const rendered = builtIn.tsup.renderString()
    expect(rendered).toContain(`  format: ['esm'],\n`)
    expect(rendered).not.toContain('cjs')
  })

  it('should render no dtsResolve in the built-in tsup config: tsup has no such option, build-lib passes --dts-resolve', () => {
    expect(builtIn.tsup.renderString()).not.toContain('dtsResolve')
  })

  it('should render a tsup config that spreads the base of the repo, which builds ESM only, from repo.config.ts', () => {
    expect(createFileTemplates(configured).tsup.renderString()).toBe(
      [
        `import base from '../../tsup.config.base.mjs'`,
        `import { defineConfig } from 'tsup'`,
        '',
        `// @type {import('tsup').defineConfig}`,
        'export default defineConfig({ ...base })',
        '',
      ].join('\n')
    )
    const base = fs.readFileSync(upath.join(root, 'tsup.config.base.mjs'), 'utf8')
    expect(base).toContain(`  format: ['esm'],\n`)
    expect(base).not.toContain('cjs')
  })

  it('should be given by repo.config.ts only the templates that differ from the built-in ones', () => {
    const ofRepo = createFileTemplates(configured)
    const options = { libraryName: '@bemoje/new' }
    for (const key of Object.keys(configured) as (keyof typeof builtIn)[]) {
      expect(ofRepo[key].renderString(options), key).not.toBe(builtIn[key].renderString(options))
    }
  })

  it('should render the README with the name of the lib', () => {
    expect(builtIn.readmeMd.renderString({ libraryName: '@bemoje/new' })).toMatch(/^# @bemoje\/new\n/)
  })

  describe('in the built-in templates and in those of the repo', () => {
    const cases = [
      ['built-in', builtIn],
      ['repo.config.ts', createFileTemplates(configured)],
    ] as const

    it.each(cases)(
      'should render a README that the task readme can write the exports of the lib into (%s)',
      (_, t) => {
        const readme = t.readmeMd.renderString({ libraryName: '@bemoje/new' })
        expect(spliceReadmeExports(readme, ['- one'], 'README.md')).toContain('\n- one\n')
      }
    )

    it.each(cases)('should render an index that is a module, and not an empty file (%s)', (_, t) => {
      expect(t.indexTs.renderString()).toBe('export {}\n')
    })
  })

  describe(createFileTemplates.name, () => {
    it('should render the content it is given in place of the built-in content', () => {
      const ours = createFileTemplates({ readmeMd: ['# {{libraryName}}', '', 'Ours.', ''] })
      expect(ours.readmeMd.renderString({ libraryName: '@bemoje/new' })).toBe('# @bemoje/new\n\nOurs.\n')
    })

    it('should keep the built-in content of the templates it is given nothing for', () => {
      const ours = createFileTemplates({ readmeMd: ['# {{libraryName}}', ''] })
      expect(ours.tsup.renderString()).toBe(builtIn.tsup.renderString())
      expect(ours.packageJson.renderString({ libraryName: '@bemoje/new' })).toBe(
        builtIn.packageJson.renderString({ libraryName: '@bemoje/new' })
      )
    })

    it('should refuse content that leaves out a variable of the template', () => {
      expect(() => createFileTemplates({ readmeMd: ['# A fixed title', ''] })).toThrow(
        'Template does not include variable: libraryName'
      )
    })
  })
})
