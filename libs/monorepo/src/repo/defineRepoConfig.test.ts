import { defineRepoConfig } from './defineRepoConfig'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(defineRepoConfig.name, () => {
  const semanticExtnamePrefixes = {
    d: 'd',
    test: 't',
    spec: 's',
    example: 'e',
    benchmark: 'b',
    config: 'c',
    temp: 't',
  }
  const vitest = { tests: { include: ['src/**/*.test.ts'], exclude: [] }, coverage: { include: [], exclude: [] } }

  it('should give the config back as it is', () => {
    const config = {
      configFiles: {
        root: { eslint: ['eslint.config.ts'], git: ['.gitignore'] },
        workspace: { package: ['package.json'] },
      },
      semanticExtnamePrefixes,
      tools: {
        eslint: { files: ['**/*.ts'], ignoredBy: ['.gitignore' as const], configuredBy: ['eslint' as const] },
        prettier: { files: [], ignoredBy: [], configuredBy: [] },
        knip: { files: [], ignoredBy: [], configuredBy: ['package' as const] },
        typescript: { projects: [], configuredBy: [] },
        vitest: { configuredBy: [], ...vitest },
      },
    }
    expect(defineRepoConfig(config)).toBe(config)
  })

  it("should take devkit's settings: the templates it changes, and no other", () => {
    const tools = {
      eslint: { files: [], ignoredBy: [], configuredBy: [] },
      prettier: { files: [], ignoredBy: [], configuredBy: [] },
      knip: { files: [], ignoredBy: [], configuredBy: [] },
      typescript: { projects: [], configuredBy: [] },
      vitest: { configuredBy: [], ...vitest },
    }
    const configFiles = { root: {}, workspace: {} }
    const devkit = {
      templates: { files: { tsup: ['export default {}', ''] }, commands: { openFileInIDE: 'idea {{filepath}}' } },
    }
    expect(defineRepoConfig({ configFiles, semanticExtnamePrefixes, tools, devkit }).devkit).toBe(devkit)
    defineRepoConfig({
      configFiles,
      semanticExtnamePrefixes,
      tools,
      // @ts-expect-error: devkit has no template of that name
      devkit: { templates: { files: { eslintConfig: [] } } },
    })
    defineRepoConfig({
      configFiles,
      semanticExtnamePrefixes,
      tools,
      // @ts-expect-error: a text file is an array of lines
      devkit: { templates: { files: { readmeMd: '# {{libraryName}}' } } },
    })
  })

  it('should take only a key of configFiles where a tool names the files that configure it', () => {
    defineRepoConfig({
      configFiles: { root: { eslint: ['eslint.config.ts'] }, workspace: {} },
      semanticExtnamePrefixes,
      tools: {
        // @ts-expect-error: 'nowhere' names no config files
        eslint: { files: [], ignoredBy: [], configuredBy: ['nowhere'] },
        prettier: { files: [], ignoredBy: [], configuredBy: ['eslint'] },
        knip: { files: [], ignoredBy: [], configuredBy: [] },
        typescript: { projects: [], configuredBy: [] },
        vitest: { configuredBy: [], ...vitest },
      },
    })
  })

  it('should take only a config file of the root where a tool names the ignore files it honours', () => {
    defineRepoConfig({
      configFiles: { root: { git: ['.gitattributes', '.gitignore'] }, workspace: { package: ['.npmignore'] } },
      semanticExtnamePrefixes,
      tools: {
        eslint: { files: [], ignoredBy: ['.gitignore'], configuredBy: [] },
        // @ts-expect-error: '.prettierignore' is no config file of the root
        prettier: { files: [], ignoredBy: ['.prettierignore'], configuredBy: [] },
        // @ts-expect-error: a config file of a workspace is not one of the root
        knip: { files: [], ignoredBy: ['.npmignore'], configuredBy: [] },
        typescript: { projects: [], configuredBy: [] },
        vitest: { configuredBy: [], ...vitest },
      },
    })
  })
})
