import { defineRepoConfig } from './defineRepoConfig'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(defineRepoConfig.name, () => {
  const tools = {
    eslint: { files: [], configuredBy: [] },
    prettier: { files: [], configuredBy: [] },
    knip: { files: [], configuredBy: [] },
    typescript: { projects: [], configuredBy: [] },
    vitest: { configuredBy: [], tests: [], coverage: [] },
  }

  it('should give the config back as it is', () => {
    const config = {
      tags: { ts: '**/*.ts', test: { files: '**/*.test.ts', what: 'tests' }, eslint: 'eslint.config.ts' },
      tools: { ...tools, eslint: { files: ['ts', '!ignored'], configuredBy: ['eslint'] } },
    } as const
    expect(defineRepoConfig(config)).toBe(config)
  })

  it("should take devkit's settings: the templates it changes, and no other", () => {
    const devkit = {
      templates: { files: { tsup: ['export default {}', ''] }, commands: { openFileInIDE: 'idea {{filepath}}' } },
    }
    expect(defineRepoConfig({ tags: {}, tools, devkit }).devkit).toBe(devkit)
    defineRepoConfig({
      tags: {},
      tools,
      // @ts-expect-error: devkit has no template of that name
      devkit: { templates: { files: { eslintConfig: [] } } },
    })
    defineRepoConfig({
      tags: {},
      tools,
      // @ts-expect-error: a text file is an array of lines
      devkit: { templates: { files: { readmeMd: '# {{libraryName}}' } } },
    })
  })

  it('should take only the name of a tag it declares or one devkit provides, in a tag, a query and configuredBy', () => {
    defineRepoConfig({
      tags: {
        ts: '**/*.ts',
        mine: { any: ['ts', 'lib'], not: ['ignored'] },
        // @ts-expect-error: nowhere is no tag
        wrong: { any: ['nowhere'] },
      },
      tools: {
        ...tools,
        eslint: { files: ['ts', '!ignored', { or: ['mine', 'app'] }], configuredBy: ['mine', 'published'] },
        // @ts-expect-error: nowhere is no tag
        prettier: { files: ['!nowhere'], configuredBy: [] },
        // @ts-expect-error: nowhere is no tag
        knip: { files: [], configuredBy: ['nowhere'] },
      },
    })
  })
})
