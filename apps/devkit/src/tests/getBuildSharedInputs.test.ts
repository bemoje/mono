// The files that the build commands load, which it follows from their source, and the configs the builds read
// @reads apps/devkit/src/**/*.ts libs/*/src/**/*.ts **/package.json **/tsconfig*.json **/tsup.config*.ts repo.config.ts .gitignore

import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getBuildCommandFiles } from '../lib/getBuildSharedInputs'
import { getBuildRootConfigs } from '../lib/getBuildSharedInputs'
import { getBuildSharedInputs } from '../lib/getBuildSharedInputs'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { isTagged } from '@bemoje/tags/isTagged'
import { it } from 'vitest'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
import os from 'node:os'
import upath from 'upath'

describe(getBuildSharedInputs.name, () => {
  const root = getRepoRootDirpath()

  it('should hold the files of the build commands, the root configs and what decides the installed versions', () => {
    const inputs = getBuildSharedInputs(root)
    expect(inputs).toEqual([
      ...getBuildCommandFiles(root),
      ...getBuildRootConfigs(root),
      'package.json',
      'yarn.lock',
      '.yarnrc.yml',
    ])
    expect(inputs).toContain('apps/devkit/src/commands/build_lib.ts')
  })
})

describe(getBuildRootConfigs.name, () => {
  it('should be, in this repo, the root tsconfig files and the base that every lib spreads (tsup.config.base.ts)', () => {
    expect(getBuildRootConfigs(getRepoRootDirpath())).toEqual([
      'tsconfig.json',
      'tsconfig.paths.json',
      'tsup.config.base.ts',
    ])
  })

  it('should give only config files that the repo.config.ts of this repo declares: the tag config', async () => {
    const root = getRepoRootDirpath()
    const { tags } = getRepoTags(root, (await loadRepoConfig(root)).config)
    const files = getBuildRootConfigs(root)
    expect(files.length).toBeGreaterThan(0)
    expect(
      files.filter((file) => {
        return !isTagged(tags, file, 'config')
      })
    ).toEqual([])
  })

  it('should follow what the tsconfig.json of a lib or an app extends, however deep, and what the tsup config of a lib imports', () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'build-root-configs-')))
    try {
      const files: Record<string, string | object> = {
        'package.json': { workspaces: ['libs/*', 'apps/*', 'tools'] },
        'tsconfig.json': { extends: ['./configs/strict', '@tsconfig/node24/tsconfig.json'] },
        'configs/strict.json': { extends: './base.json' },
        'configs/base.json': {},
        'tsconfig.unread.json': {},
        'tsup.config.base.ts': 'export default {}\n',
        'libs/a/package.json': { name: '@fix/a' },
        'libs/a/tsconfig.json': { extends: '../../tsconfig.json' },
        'libs/a/tsup.config.ts': "import base from '../../tsup.config.base.ts'\nexport default base\n",
        'apps/b/package.json': { name: 'b' },
        'apps/b/tsconfig.json': { extends: './tsconfig.own.json' },
        'apps/b/tsconfig.own.json': { extends: '../../configs/base.json' },
        // Neither a lib nor an app: not built
        'tools/package.json': { name: 'tools' },
        'tools/tsconfig.json': { extends: '../tsconfig.unread.json' },
      }
      for (const [file, content] of Object.entries(files)) {
        const filepath = upath.join(root, file)
        if (typeof content === 'string') {
          fs.outputFileSync(filepath, content)
        } else {
          fs.outputJsonSync(filepath, content)
        }
      }
      expect(getBuildRootConfigs(root)).toEqual([
        'configs/base.json',
        'configs/strict.json',
        'tsconfig.json',
        'tsup.config.base.ts',
      ])
    } finally {
      fs.removeSync(root)
    }
  })
})
