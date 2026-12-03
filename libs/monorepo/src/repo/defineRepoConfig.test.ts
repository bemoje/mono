import { defineRepoConfig } from './defineRepoConfig'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(defineRepoConfig.name, () => {
  const ignoreFiles = { git: '.gitignore', prettier: '.prettierignore' }
  const semanticExtnamePrefixes = {
    d: 'd',
    test: 't',
    spec: 's',
    examples: 'e',
    benchmark: 'b',
    config: 'c',
    temp: 't',
  }
  const vitest = { tests: { include: ['src/**/*.test.ts'], exclude: [] }, coverage: { include: [], exclude: [] } }

  it('should give the config back as it is', () => {
    const config = {
      configFiles: { root: { eslint: ['eslint.config.ts'] }, workspace: { package: ['package.json'] } },
      ignoreFiles,
      semanticExtnamePrefixes,
      tools: {
        eslint: { files: ['**/*.ts'], ignoredBy: ['git' as const], configuredBy: ['eslint' as const] },
        prettier: { files: [], ignoredBy: [], configuredBy: [] },
        knip: { files: [], ignoredBy: [], configuredBy: ['package' as const] },
        typescript: { projects: [], configuredBy: [] },
        vitest: { configuredBy: [], ...vitest },
      },
    }
    expect(defineRepoConfig(config)).toBe(config)
  })

  it('should take only a key of configFiles where a tool names the files that configure it', () => {
    defineRepoConfig({
      configFiles: { root: { eslint: ['eslint.config.ts'] }, workspace: {} },
      ignoreFiles,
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
})
