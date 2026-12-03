import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findRepoConfig } from './findRepoConfig'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(findRepoConfig.name, () => {
  const dirs: string[] = []
  afterAll(() => dirs.forEach((dir) => fs.removeSync(dir)))
  const repoWith = (code?: string) => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'find-repo-config-')))
    dirs.push(root)
    if (code !== undefined) {
      fs.outputFileSync(upath.join(root, 'repo.config.ts'), code)
    }
    return root
  }

  it('should give the default export of the repo.config.ts in the root', async () => {
    const root = repoWith("export default { tools: { eslint: { files: ['**/*.ts'] } } }\n")
    expect(await findRepoConfig(root)).toEqual({ tools: { eslint: { files: ['**/*.ts'] } } })
  })

  it('should give undefined when the root has no repo.config.ts', async () => {
    expect(await findRepoConfig(repoWith())).toBeUndefined()
  })

  it('should say so when the file does not export a config', async () => {
    const root = repoWith('export const nothing = 1\n')
    await expect(findRepoConfig(root)).rejects.toThrow(
      `${upath.join(root, 'repo.config.ts')} has no default export with the files of its tools`
    )
  })
})
