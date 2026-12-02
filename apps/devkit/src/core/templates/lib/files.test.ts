import { createFileTemplates } from './files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { files } from './files'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import pathe from 'pathe'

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

  it('should render a tsup config that spreads the base of the repo, which builds ESM only, from the config file of the repo', () => {
    const root = getRepoRootDirpath()
    const configured = fs.readJsonSync(pathe.join(root, 'devkit.config.json')).templates.files.tsup
    expect(createFileTemplates({ tsup: configured }).tsup.renderString()).toBe(
      [
        `import base from '../../tsup.config.base.mjs'`,
        `import { defineConfig } from 'tsup'`,
        '',
        '// What this lib builds differently from the base goes after it',
        'export default defineConfig({ ...base })',
        '',
      ].join('\n')
    )
    const base = fs.readFileSync(pathe.join(root, 'tsup.config.base.mjs'), 'utf8')
    expect(base).toContain(`  format: ['esm'],\n`)
    expect(base).not.toContain('cjs')
  })

  it('should render the README with the name of the lib', () => {
    expect(files.readmeMd.renderString({ libraryName: '@bemoje/new' })).toBe('# @bemoje/new\n')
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
