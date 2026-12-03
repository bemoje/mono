import type { Logger } from '@bemoje/node/createLogger'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixWorkspaceImportsAction } from './fix_workspace_imports'
import fs from 'fs-extra'
import { getWorkspaceSelfImports } from '@bemoje/monorepo/getWorkspaceSelfImports'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getWorkspaces', () => {
  return { getWorkspaces: vi.fn() }
})
vi.mock('@bemoje/monorepo/getWorkspaceSelfImports', async (importOriginal) => {
  return {
    getWorkspaceSelfImports: vi.fn(
      (await importOriginal<typeof import('@bemoje/monorepo/getWorkspaceSelfImports')>()).getWorkspaceSelfImports
    ),
  }
})

describe(fixWorkspaceImportsAction.name, () => {
  it('should replace the name as it is, not as a pattern, and say how many imports it fixed', async () => {
    const dir = fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-workspace-imports-'))
    const filepath = upath.join(dir, 'file.ts')
    fs.writeFileSync(filepath, "import { a } from 'lodash.merge'\nimport { b } from 'lodashXmerge'\n")
    vi.mocked(getWorkspaces).mockReturnValue([{ path: '/repo/libs/x' }] as never)
    vi.mocked(getWorkspaceSelfImports).mockReturnValueOnce([
      {
        filepath,
        statement: "import { a } from 'lodash.merge'",
        fixedStatement: "import { a } from './merge'",
        replaceValue: 'lodash.merge',
        withValue: './merge',
      },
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

  it('should point each self-import at its own target, and change nothing else that names the workspace', async () => {
    // A lib with two self-imports in one file, a self-import by subpath, and the name in a string
    const dir = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-workspace-imports-'))))
    const filepath = upath.join(dir, 'src/nested/self.ts')
    fs.outputFileSync(upath.join(dir, 'src/one.ts'), 'export const one = 1\n')
    fs.outputFileSync(upath.join(dir, 'src/index.ts'), "export * from './one'\n")
    fs.outputFileSync(
      filepath,
      [
        "import { one } from '@fix/a'",
        "import { other } from '@fix/a'",
        "import { sub } from '@fix/a/sub'",
        '',
        "export const self = [one, other, sub, '@fix/a']",
        '',
      ].join('\n')
    )
    vi.mocked(getWorkspaces).mockReturnValue([
      { name: '@fix/a', path: dir, relativePath: 'libs/a', origin: 'libs', packageJson: {} },
    ])
    const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger
    try {
      await fixWorkspaceImportsAction({ yes: true }, { logger })
      expect(fs.readFileSync(filepath, 'utf8')).toBe(
        [
          "import { one } from '../one'",
          "import { other } from '../index'",
          "import { sub } from '@fix/a/sub'",
          '',
          "export const self = [one, other, sub, '@fix/a']",
          '',
        ].join('\n')
      )
      expect(logger.info).toHaveBeenLastCalledWith('2 imports fixed.')
    } finally {
      fs.removeSync(dir)
    }
  })

  it('should fail, after it has fixed what it could, when an import is no longer in its file', async () => {
    const dir = fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-workspace-imports-'))
    const filepath = upath.join(dir, 'file.ts')
    fs.writeFileSync(filepath, "import { a } from './a'\n")
    vi.mocked(getWorkspaces).mockReturnValue([{ path: '/repo/libs/x' }] as never)
    vi.mocked(getWorkspaceSelfImports).mockReturnValueOnce([
      {
        filepath,
        statement: "import { a } from '@fix/x'",
        fixedStatement: "import { a } from './a'",
        replaceValue: '@fix/x',
        withValue: './a',
      },
    ])
    const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger
    try {
      await expect(fixWorkspaceImportsAction({ yes: true }, { logger })).rejects.toThrow(
        `Could not fix 1 import: ${filepath}`
      )
      expect(logger.error).toHaveBeenCalledWith(`Failed to fix import in ${filepath}`)
      expect(fs.readFileSync(filepath, 'utf8')).toBe("import { a } from './a'\n")
    } finally {
      fs.removeSync(dir)
    }
  })
})
