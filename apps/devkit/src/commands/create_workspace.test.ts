import type { Logger } from '@bemoje/node/createLogger'
import { afterAll } from 'vitest'
import { createLibsWorkspaceAction } from './create_workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => ({ getRepoRootDirpath: vi.fn() }))

describe(createLibsWorkspaceAction.name, () => {
  // A repo with one lib in the scope @fix
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-workspace-')))
  fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'root', workspaces: ['libs/*'] })
  fs.outputJsonSync(upath.join(root, 'tsconfig.paths.json'), { compilerOptions: { paths: {} } })
  fs.outputJsonSync(upath.join(root, 'libs/a/package.json'), { name: '@fix/a' })
  vi.mocked(getRepoRootDirpath).mockReturnValue(root)
  const logger = { info: vi.fn(), log: vi.fn(), debug: vi.fn() } as unknown as Logger
  afterAll(() => fs.removeSync(root))

  it('should write nothing on a dry run: no lib folder, and the tsconfig paths as they were', async () => {
    const pathsBefore = fs.readFileSync(upath.join(root, 'tsconfig.paths.json'), 'utf8')
    await createLibsWorkspaceAction('new', { dryRun: true }, { logger })
    expect(fs.existsSync(upath.join(root, 'libs/new'))).toBe(false)
    expect(fs.readFileSync(upath.join(root, 'tsconfig.paths.json'), 'utf8')).toBe(pathsBefore)
    expect(logger.info).toHaveBeenCalledWith(`dryRun. Not written: ${upath.join(root, 'libs/new/package.json')}`)
  })
})
