// @reads devkit.config.json tsup.config.base.mjs package.json

import { createFileTemplates } from './files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { files } from './files'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { spliceReadmeExports } from '../../../lib/spliceReadmeExports'
import upath from 'upath'

describe('file templates', () => {
  it('should render the package.json of a new lib: private, ready to be published under its name, and without scripts', () => {
    const packageJson = JSON.parse(files.packageJson.renderString({ libraryName: '@bemoje/new' }))
    expect(packageJson.publishConfig).toEqual({ access: 'public' })
    expect(packageJson).toMatchObject({ name: '@bemoje/new', private: true })
    // devkit builds and publishes it from the repo root
    expect(packageJson.scripts).toBeUndefined()
  })

  it('should render a tsup config that builds ESM only in the built-in template', () => {
    const rendered = files.tsup.renderString()
    expect(rendered).toContain(`  format: ['esm'],\n`)
    expect(rendered).not.toContain('cjs')
  })

  it('should render no dtsResolve in the built-in tsup config: tsup has no such option, build-lib passes --dts-resolve', () => {
    expect(files.tsup.renderString()).not.toContain('dtsResolve')
  })

  it('should render a tsup config that spreads the base of the repo, which builds ESM only, from the config file of the repo', () => {
    const root = getRepoRootDirpath()
    const configured = fs.readJsonSync(upath.join(root, 'devkit.config.json')).templates.files.tsup
    expect(createFileTemplates({ tsup: configured }).tsup.renderString()).toBe(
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

  it('should render the README with the name of the lib', () => {
    expect(files.readmeMd.renderString({ libraryName: '@bemoje/new' })).toMatch(/^# @bemoje\/new\n/)
  })

  describe('in the built-in templates and in the config file of the repo', () => {
    const root = getRepoRootDirpath()
    const configured = fs.readJsonSync(upath.join(root, 'devkit.config.json')).templates.files
    const cases = [
      ['built-in', files],
      ['config file', createFileTemplates(configured)],
    ] as const

    it.each(cases)(
      'should render a README that build-readme can write the exports of the lib into (%s)',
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
      const configured = createFileTemplates({ readmeMd: ['# {{libraryName}}', '', 'Ours.', ''] })
      expect(configured.readmeMd.renderString({ libraryName: '@bemoje/new' })).toBe('# @bemoje/new\n\nOurs.\n')
    })

    it('should keep the built-in content of the templates it is given nothing for', () => {
      const configured = createFileTemplates({ readmeMd: ['# {{libraryName}}', ''] })
      expect(configured.tsup.renderString()).toBe(files.tsup.renderString())
      expect(configured.packageJson.renderString({ libraryName: '@bemoje/new' })).toBe(
        files.packageJson.renderString({ libraryName: '@bemoje/new' })
      )
    })

    it('should refuse content that leaves out a variable of the template', () => {
      expect(() => createFileTemplates({ readmeMd: ['# A fixed title', ''] })).toThrow(
        'Template does not include variable: libraryName'
      )
    })
  })
})
