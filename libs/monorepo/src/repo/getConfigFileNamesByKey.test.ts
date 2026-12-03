import type { RepoConfig } from './defineRepoConfig'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getConfigFileNamesByKey } from './getConfigFileNamesByKey'
import { it } from 'vitest'

describe(getConfigFileNamesByKey.name, () => {
  it('should give the names of the config files of each key, of the root and of a workspace, each once', () => {
    const config = {
      configFiles: {
        root: {
          typescript: ['tsconfig.json', 'tsconfig.paths.json'],
          git: ['.gitattributes'],
          package: ['package.json'],
          none: undefined,
        },
        workspace: {
          package: ['package.json'],
          typescript: ['tsconfig.json'],
          tsup: ['tsup.config.mjs'],
          x: undefined,
        },
      },
      ignoreFiles: { git: '.gitignore', prettier: '.prettierignore' },
    } as unknown as RepoConfig
    expect(getConfigFileNamesByKey(config)).toEqual({
      package: { root: ['package.json'], workspace: ['package.json'] },
      repo: { root: ['repo.config.ts'], workspace: [] },
      typescript: { root: ['tsconfig.json', 'tsconfig.paths.json'], workspace: ['tsconfig.json'] },
      git: { root: ['.gitattributes', '.gitignore'], workspace: [] },
      none: { root: [], workspace: [] },
      prettier: { root: ['.prettierignore'], workspace: [] },
      tsup: { root: [], workspace: ['tsup.config.mjs'] },
      x: { root: [], workspace: [] },
    })
  })
})
