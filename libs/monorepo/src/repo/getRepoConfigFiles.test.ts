import type { RepoConfig } from './defineRepoConfig'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoConfigFiles } from './getRepoConfigFiles'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(getRepoConfigFiles.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'get-repo-config-files-')))
  afterAll(() => fs.removeSync(root))
  fs.outputJsonSync(upath.join(root, 'package.json'), { workspaces: ['libs/*', 'apps/*', '.'] })
  for (const file of [
    'libs/a/package.json',
    'libs/a/tsconfig.json',
    'libs/a/tsup.config.mjs',
    'libs/b/package.json',
    'libs/b/tsconfig.json',
    'apps/c/package.json',
  ]) {
    fs.outputFileSync(upath.join(root, file), '{}')
  }
  const config = {
    configFiles: {
      root: {
        typescript: ['tsconfig.json'],
        git: ['.gitattributes'],
        eslint: ['eslint.config.ts'],
        none: undefined,
      },
      workspace: {
        package: ['package.json'],
        typescript: ['tsconfig.json'],
        tsup: ['tsup.config.mjs'],
        nothing: undefined,
      },
    },
    ignoreFiles: { git: '.gitignore', prettier: '.prettierignore' },
  } as unknown as RepoConfig

  it('should give every config file by what it configures: of the root, of each workspace that has it, the ignore files, the root package.json and repo.config.ts', () => {
    expect(getRepoConfigFiles(root, config)).toEqual({
      package: ['package.json', 'apps/c/package.json', 'libs/a/package.json', 'libs/b/package.json'],
      repo: ['repo.config.ts'],
      typescript: ['tsconfig.json', 'libs/a/tsconfig.json', 'libs/b/tsconfig.json'],
      git: ['.gitattributes', '.gitignore'],
      eslint: ['eslint.config.ts'],
      none: [],
      tsup: ['libs/a/tsup.config.mjs'],
      nothing: [],
      prettier: ['.prettierignore'],
    })
  })
})
