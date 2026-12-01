import { createFileTemplates } from './files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { files } from './files'
import { it } from 'vitest'

describe('file templates', () => {
  it('should render the package.json of a new lib: private, and ready to be published under the npm scope', () => {
    const packageJson = JSON.parse(files.packageJson.renderString({ libraryName: '@mono/new' }))
    expect(packageJson).toMatchObject({
      name: '@mono/new',
      private: true,
      publishConfig: { access: 'public', scope: '@bemoje' },
      scripts: { npmPublish: 'sh ../../scripts/npmPublish.sh' },
    })
  })

  it('should render the README with the name of the lib', () => {
    expect(files.readmeMd.renderString({ libraryName: '@mono/new' })).toBe('# @mono/new\n')
  })

  describe(createFileTemplates.name, () => {
    it('should render the content it is given in place of the built-in content', () => {
      const configured = createFileTemplates({ readmeMd: ['# {{libraryName}}', '', 'Ours.', ''] })
      expect(configured.readmeMd.renderString({ libraryName: '@mono/new' })).toBe('# @mono/new\n\nOurs.\n')
    })

    it('should keep the built-in content of the templates it is given nothing for', () => {
      const configured = createFileTemplates({ readmeMd: ['# {{libraryName}}', ''] })
      expect(configured.tsup.renderString()).toBe(files.tsup.renderString())
      expect(configured.packageJson.renderString({ libraryName: '@mono/new' })).toBe(
        files.packageJson.renderString({ libraryName: '@mono/new' })
      )
    })

    it('should refuse content that leaves out a variable of the template', () => {
      expect(() => createFileTemplates({ readmeMd: ['# A fixed title', ''] })).toThrow(
        'Template does not include variable: libraryName'
      )
    })
  })
})
