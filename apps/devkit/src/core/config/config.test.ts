import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { loadDevkitConfig } from './config'
import os from 'node:os'
import { parseRepoConfig } from '@bemoje/monorepo/parseRepoConfig'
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
  const devkit = { templates: { files: { tsup: ['a', 'b'] } } }

  // The other parts of a repo.config.ts, without a problem
  const rest = parseRepoConfig({}).config

  it('should give the devkit part of the repo.config.ts of the root', async () => {
    const root = repoWith({
      'repo.config.ts': `export default ${JSON.stringify({ ...rest, devkit })}\n`,
    })
    const warn = vi.fn()
    expect(await loadDevkitConfig(root, warn)).toEqual(devkit)
    expect(warn).not.toHaveBeenCalled()
  })

  it('should give no settings, so that every one is the built-in one, for a repo.config.ts without a devkit part', async () => {
    const root = repoWith({ 'repo.config.ts': `export default ${JSON.stringify(rest)}\n` })
    expect(await loadDevkitConfig(root, vi.fn())).toEqual({})
  })

  it('should warn of each problem of repo.config.ts, and give what it can take, the built-in one for the rest', async () => {
    const broken = {
      ...rest,
      devkit: {
        templates: { commands: { openFileInIDE: 'idea {{filepath}}' }, files: { tsup: 1 } },
        theme: 'dark',
      },
    }
    const root = repoWith({ 'repo.config.ts': `export default ${JSON.stringify(broken)}\n` })
    const warn = vi.fn()
    expect(await loadDevkitConfig(root, warn)).toEqual({ templates: { files: {} } })
    expect(warn.mock.calls).toEqual([
      [
        'repo.config.ts: devkit.theme is unknown to this version of devkit, which leaves it out. It knows: templates.',
      ],
      [
        'repo.config.ts: devkit.templates.commands is replaced by programs: openFileInIDE is programs.editor, a program and its arguments, given the file last. devkit leaves it out.',
      ],
      [
        'repo.config.ts: devkit.templates.files.tsup has to be a list of strings, its lines. devkit takes the built-in one.',
      ],
    ])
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
