import { createFileTemplates } from './files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { files } from './files'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'

describe('file templates', () => {
  it('should render the package.json of a new lib: private, ready to be published under its name, and without scripts', () => {
    const packageJson = JSON.parse(files.packageJson.renderString({ libraryName: '@bemoje/new' }))
    expect(packageJson.publishConfig).toEqual({ access: 'public' })
    expect(packageJson).toMatchObject({ name: '@bemoje/new', private: true })
    // devkit builds and publishes it from the repo root
    expect(packageJson.scripts).toBeUndefined()
  })

  it('should render a tsup config that builds ESM only, in the built-in template and in the config file of the repo', () => {
    const configured = fs.readJsonSync(upath.join(getRepoRootDirpath(), 'devkit.config.json')).templates.files.tsup
    for (const tsup of [files.tsup, createFileTemplates({ tsup: configured }).tsup]) {
      const rendered = tsup.renderString()
      expect(rendered).toContain(`  format: ['esm'],\n`)
      expect(rendered).not.toContain('cjs')
    }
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
