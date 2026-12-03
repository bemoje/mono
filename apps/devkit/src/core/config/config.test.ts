import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { loadDevkitConfig } from './config'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

describe(loadDevkitConfig.name, () => {
  const dirs: string[] = []
  afterAll(() => dirs.forEach((dir) => fs.removeSync(dir)))
  const repoWith = (files: Record<string, string>) => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'load-devkit-config-')))
    dirs.push(root)
    for (const [file, content] of Object.entries(files)) {
      fs.outputFileSync(upath.join(root, file), content)
    }
    return root
  }
  const devkit = { templates: { commands: { openFileInIDE: 'idea {{filepath}}' } } }

  it('should give the devkit part of the repo.config.ts of the root', async () => {
    const root = repoWith({
      'repo.config.ts': `export default { tools: {}, devkit: ${JSON.stringify(devkit)} }\n`,
    })
    const warn = vi.fn()
    expect(await loadDevkitConfig(root, warn)).toEqual(devkit)
    expect(warn).not.toHaveBeenCalled()
  })

  it('should give no settings, so that every one is the built-in one, for a repo.config.ts without a devkit part', async () => {
    const root = repoWith({ 'repo.config.ts': 'export default { tools: {} }\n' })
    expect(await loadDevkitConfig(root, vi.fn())).toEqual({})
  })

  it('should give no settings in a repo without a repo.config.ts', async () => {
    const warn = vi.fn()
    expect(await loadDevkitConfig(repoWith({}), warn)).toEqual({})
    expect(warn).not.toHaveBeenCalled()
  })

  it('should not read a devkit.config.json, and say in one line where its settings go now', async () => {
    const root = repoWith({ 'devkit.config.json': JSON.stringify(devkit) })
    const warn = vi.fn()
    expect(await loadDevkitConfig(root, warn)).toEqual({})
    expect(warn.mock.calls).toEqual([
      [
        `${upath.join(root, 'devkit.config.json')} is not read any more: devkit's settings are the devkit part of repo.config.ts (defineRepoConfig of @bemoje/monorepo), where its "templates" go as they are.`,
      ],
    ])
  })
})
