import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { loadRepoConfig } from './loadRepoConfig'
import os from 'node:os'
import upath from 'upath'

describe(loadRepoConfig.name, () => {
  const dirs: string[] = []
  afterAll(() => dirs.forEach((dir) => fs.removeSync(dir)))
  const repoWith = (code?: string) => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'load-repo-config-')))
    dirs.push(root)
    if (code !== undefined) {
      fs.outputFileSync(upath.join(root, 'repo.config.ts'), code)
    }
    return root
  }

  it('should give the default export of the repo.config.ts in the root', async () => {
    const root = repoWith(
      "type Git = { ignoreFiles: string[] }\nconst git: Git = { ignoreFiles: ['.gitignore'] }\nexport default { tools: { git } }\n"
    )
    expect(await loadRepoConfig(root)).toEqual({ tools: { git: { ignoreFiles: ['.gitignore'] } } })
  })

  it('should say what is missing when the root has no repo.config.ts', async () => {
    const root = repoWith()
    await expect(loadRepoConfig(root)).rejects.toThrow(
      `There is no repo.config.ts in the root of the repo (${root}). It says for each tool the files it works on`
    )
  })

  it('should say so when the file does not export a config', async () => {
    const root = repoWith('export const nothing = 1\n')
    await expect(loadRepoConfig(root)).rejects.toThrow(
      `${upath.join(root, 'repo.config.ts')} has no default export with the files of its tools`
    )
  })
})
