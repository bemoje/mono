import type { Logger } from '@bemoje/node/createLogger'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixWorkspaceImportsAction } from './fix_workspace_imports'
import fs from 'fs-extra'
import { getWorkspaceSelfImports } from '@bemoje/monorepo/getWorkspaceSelfImports'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { it } from 'vitest'
import os from 'node:os'
import pathe from 'pathe'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getWorkspaces', () => ({ getWorkspaces: vi.fn() }))
vi.mock('@bemoje/monorepo/getWorkspaceSelfImports', () => ({ getWorkspaceSelfImports: vi.fn() }))

describe(fixWorkspaceImportsAction.name, () => {
  it('should replace the name as it is, not as a pattern, and say how many imports it fixed', async () => {
    const dir = fs.mkdtempSync(pathe.join(os.tmpdir(), 'fix-workspace-imports-'))
    const filepath = pathe.join(dir, 'file.ts')
    fs.writeFileSync(filepath, "import { a } from 'lodash.merge'\nimport { b } from 'lodashXmerge'\n")
    vi.mocked(getWorkspaces).mockReturnValue([{ path: '/repo/libs/x' }] as never)
    vi.mocked(getWorkspaceSelfImports).mockReturnValue([
      { filepath, replaceValue: 'lodash.merge', withValue: './merge' },
    ])
    const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger
    try {
      await fixWorkspaceImportsAction({ yes: true }, { logger })
      expect(fs.readFileSync(filepath, 'utf8')).toBe(
        "import { a } from './merge'\nimport { b } from 'lodashXmerge'\n"
      )
      expect(logger.info).toHaveBeenLastCalledWith('1 import fixed.')
    } finally {
      fs.removeSync(dir)
    }
  })
})
