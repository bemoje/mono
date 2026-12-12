import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { loadRepoConfig } from '../loadRepoConfig'
import os from 'node:os'
import { parseRepoConfig } from '../parseRepoConfig'
import upath from 'upath'

describe(loadRepoConfig.name, () => {
  const dirs: string[] = []
  afterAll(() => {
    return dirs.forEach((dir) => {
      return fs.removeSync(dir)
    })
  })
  const repoWith = (code?: string) => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'load-repo-config-')))
    dirs.push(root)
    if (code !== undefined) {
      fs.outputFileSync(upath.join(root, 'repo.config.ts'), code)
    }
    return root
  }

  it('should give the repo.config.ts in the root as findRepoConfig gives it', async () => {
    const root = repoWith("export default { tags: { test: '**/*.test.ts' } }\n")
    expect(await loadRepoConfig(root)).toEqual(parseRepoConfig({ tags: { test: '**/*.test.ts' } }))
  })

  it('should say what is missing when the root has no repo.config.ts', async () => {
    const root = repoWith()
    await expect(loadRepoConfig(root)).rejects.toThrow(
      `There is no repo.config.ts in the root of the repo (${root}). It says for each tool the files it works on`
    )
  })

  it('should not throw for a file that does not export a config, and give its problem', async () => {
    const root = repoWith('export const nothing = 1\n')
    expect(await loadRepoConfig(root)).toEqual(parseRepoConfig(undefined))
  })
})
