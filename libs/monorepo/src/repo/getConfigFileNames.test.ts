import type { RepoConfig } from './defineRepoConfig'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getConfigFileNames } from './getConfigFileNames'
import { it } from 'vitest'

describe(getConfigFileNames.name, () => {
  it('should give the name of every config file the config declares, each once', () => {
    const config = {
      configFiles: {
        root: {
          typescript: ['tsconfig.json', 'tsconfig.paths.json'],
          eslint: ['eslint.config.ts'],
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
    expect(getConfigFileNames(config)).toEqual([
      'package.json',
      'repo.config.ts',
      'tsconfig.json',
      'tsconfig.paths.json',
      'eslint.config.ts',
      '.gitignore',
      '.prettierignore',
      'tsup.config.mjs',
    ])
  })
})
