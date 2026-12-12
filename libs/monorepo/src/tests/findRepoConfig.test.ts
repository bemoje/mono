import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findRepoConfig } from '../findRepoConfig'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { parseRepoConfig } from '../parseRepoConfig'
import upath from 'upath'

describe(findRepoConfig.name, () => {
  const dirs: string[] = []
  afterAll(() => {
    return dirs.forEach((dir) => {
      return fs.removeSync(dir)
    })
  })
  const repoWith = (code?: string) => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'find-repo-config-')))
    dirs.push(root)
    if (code !== undefined) {
      fs.outputFileSync(upath.join(root, 'repo.config.ts'), code)
    }
    return root
  }
  const config = {
    tags: { ts: '**/*.ts', eslint: 'eslint.config.ts', test: { files: '**/*.test.ts', what: 'tests' } },
    tools: {
      eslint: { files: ['ts', '!ignored'], configuredBy: ['eslint'] },
      prettier: { files: [], configuredBy: [] },
      knip: { files: [], configuredBy: [] },
      typescript: { projects: [], configuredBy: [] },
      vitest: { configuredBy: [], tests: ['test'], coverage: [] },
    },
  }

  it('should give the default export of the repo.config.ts in the root, checked, with its types stripped', async () => {
    const root = repoWith(
      `type Config = typeof config\nconst config = ${JSON.stringify(config)}\nexport default config as Config\n`
    )
    expect(await findRepoConfig(root)).toEqual({ config, problems: [] })
  })

  it('should give undefined when the root has no repo.config.ts', async () => {
    expect(await findRepoConfig(repoWith())).toBeUndefined()
  })

  it('should give what it can take of a config that is not right, with the problems of the rest', async () => {
    const root = repoWith(`export default ${JSON.stringify({ ...config, ignoreFiles: { git: '.gitignore' } })}\n`)
    const found = await findRepoConfig(root)
    expect(found?.config).toEqual(config)
    expect(
      found?.problems.map(({ key }) => {
        return key
      })
    ).toEqual(['default export.ignoreFiles'])
  })

  it('should take nothing of a file without a default export, with one problem', async () => {
    expect(await findRepoConfig(repoWith('export const nothing = 1\n'))).toEqual(parseRepoConfig(undefined))
  })

  it('should say why a file that throws what is no error cannot be loaded', async () => {
    const found = await findRepoConfig(repoWith("throw 'not ready'\n"))
    expect(
      found?.problems.map(({ message }) => {
        return message
      })
    ).toEqual(['repo.config.ts: it cannot be loaded, so devkit takes none of it: not ready'])
  })

  it('should take nothing of a file that cannot be loaded, with one problem that says why, and not throw', async () => {
    const found = await findRepoConfig(repoWith("import x from './not-there.ts'\nexport default x\n"))
    expect(found?.config).toEqual(parseRepoConfig({}).config)
    expect(found?.problems).toEqual([
      {
        file: 'repo.config.ts',
        key: 'default',
        message: expect.stringMatching(
          /^repo\.config\.ts: it cannot be loaded, so devkit takes none of it: .*not-there/
        ),
      },
    ])
  })
})
