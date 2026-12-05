import type { Logger } from '@bemoje/node/Logger'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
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
vi.mock('@bemoje/terminal/confirmPrompt', () => {
  return { confirmPrompt: vi.fn() }
})

// Every way an import of the lib by its own name can be written, and what each one becomes
const SELF = [
  "import { one } from '@fix/a'; import { two } from '@fix/a'",
  "  import { indented } from '@fix/a'",
  "import data from '@fix/a' with { type: 'json' }",
  'import {',
  '  // the one',
  '  one as again, /* and no other */',
  '} from "@fix/a";',
  "export { two as reexported } from '@fix/a'",
  "import { sub } from '@fix/a/sub'",
  '',
  "export const self = [one, two, indented, data, again, sub, '@fix/a']",
  '',
].join('\n')
const FIXED = [
  "import { one } from '../one'; import { two } from '../two'",
  "  import { indented } from '../index'",
  "import data from '../index' with { type: 'json' }",
  'import {',
  '  // the one',
  '  one as again, /* and no other */',
  '} from "../one";',
  "export { two as reexported } from '../two'",
  "import { sub } from '@fix/a/sub'",
  '',
  "export const self = [one, two, indented, data, again, sub, '@fix/a']",
  '',
].join('\n')

describe(fixWorkspaceImportsAction.name, () => {
  let dir: string
  let filepath: string
  let logger: Logger

  beforeEach(() => {
    // A lib with self-imports in a nested file, a self-import by subpath, and the name in a string
    dir = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-workspace-imports-'))))
    filepath = upath.join(dir, 'src/nested/self.ts')
    fs.outputFileSync(upath.join(dir, 'src/one.ts'), 'export const one = 1\n')
    fs.outputFileSync(upath.join(dir, 'src/two.ts'), 'export const two = 2\n')
    fs.outputFileSync(upath.join(dir, 'src/index.ts'), "export * from './one'\nexport * from './two'\n")
    fs.outputFileSync(filepath, SELF)
    const workspace = new Workspace({ path: dir, root: upath.dirname(dir), packageJson: { name: '@fix/a' } })
    vi.mocked(getWorkspaces).mockReturnValue([workspace])
    logger = { info: vi.fn(), error: vi.fn(), debug: vi.fn() } as unknown as Logger
  })
  afterEach(() => {
    fs.removeSync(dir)
    vi.mocked(confirmPrompt).mockReset()
  })

  it('should replace only the specifier of each self-import, where the parser found it, and say how many', async () => {
    await fixWorkspaceImportsAction({ yes: true, isFix: true }, { logger })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(FIXED)
    expect(logger.info).toHaveBeenCalledWith(expect.stringContaining("Replace '"))
    expect(logger.info).toHaveBeenLastCalledWith('6 imports fixed.')
  })

  it('should change nothing on a second run', async () => {
    await fixWorkspaceImportsAction({ yes: true, silent: true, isFix: true }, { logger })
    await fixWorkspaceImportsAction({ yes: true, isFix: true }, { logger })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(FIXED)
    expect(logger.info).toHaveBeenLastCalledWith('0 imports fixed.')
  })

  it('should fix only what is confirmed, and nothing on a dry run or without the fix of imports', async () => {
    vi.mocked(confirmPrompt).mockResolvedValue(false)
    vi.mocked(confirmPrompt).mockResolvedValueOnce(true)
    await fixWorkspaceImportsAction({ silent: true, isFix: true }, { logger })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(SELF.replace("'@fix/a'", "'../one'"))

    await fixWorkspaceImportsAction({ yes: true, dryRun: true, debug: true, isFix: true }, { logger })
    await fixWorkspaceImportsAction({ yes: true, fixes: ['other'], isFix: true }, { logger })
    await fixWorkspaceImportsAction({ yes: true, workspaces: 'other', isFix: true }, { logger })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(SELF.replace("'@fix/a'", "'../one'"))
    expect(logger.debug).toHaveBeenCalledWith({ options: { yes: true, dryRun: true, debug: true, isFix: true } })
    expect(logger.info).toHaveBeenCalledWith(`dryRun. Action skipped: Fix import in: ${filepath}`)

    await fixWorkspaceImportsAction({ yes: true, workspaces: [upath.basename(dir)], isFix: true }, { logger })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(FIXED)
    expect(logger.info).toHaveBeenLastCalledWith('5 imports fixed.')
  })

  it('should fail, and leave the file as it is, when an import is no longer where it was', async () => {
    const found = getWorkspaceSelfImports(vi.mocked(getWorkspaces)()[0])
    fs.writeFileSync(filepath, `// A line more\n${SELF}`)
    vi.mocked(getWorkspaceSelfImports).mockReturnValueOnce(found)
    await expect(fixWorkspaceImportsAction({ yes: true, isFix: true }, { logger })).rejects.toThrow(
      `Could not fix 6 imports: ${filepath}`
    )
    expect(logger.error).toHaveBeenCalledWith(`Failed to fix import in ${filepath}`)
    expect(fs.readFileSync(filepath, 'utf8')).toBe(`// A line more\n${SELF}`)
  })

  it('should only check without isFix: write and ask nothing, and fail once naming every import to fix', async () => {
    // From the root of the repo, as every path we print
    const file = upath.relative(upath.dirname(dir), filepath)
    await expect(fixWorkspaceImportsAction({ isFix: false }, { logger })).rejects.toMatchObject({
      name: 'CheckFailedError',
      message: [
        'Incorrect imports:',
        `${file}: replace '@fix/a' with '../one'`,
        `${file}: replace '@fix/a' with '../two'`,
        `${file}: replace '@fix/a' with '../index'`,
        `${file}: replace '@fix/a' with '../index'`,
        `${file}: replace '@fix/a' with '../one'`,
        `${file}: replace '@fix/a' with '../two'`,
      ].join('\n'),
    })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(SELF)
    expect(confirmPrompt).not.toHaveBeenCalled()
    expect(logger.info).not.toHaveBeenCalled()
    // Printed too: the summary of a run shows the first line of the message only
    expect(vi.mocked(logger.error).mock.calls).toHaveLength(6)
    expect(logger.error).toHaveBeenCalledWith(`${file}: replace '@fix/a' with '../one'`)

    await fixWorkspaceImportsAction({ yes: true, isFix: true }, { logger })
    await expect(fixWorkspaceImportsAction({ isFix: false }, { logger })).resolves.toBeUndefined()
  })

  it('should say "import" for one', async () => {
    const [first] = getWorkspaceSelfImports(vi.mocked(getWorkspaces)()[0])
    vi.mocked(getWorkspaceSelfImports).mockReturnValueOnce([first])
    await fixWorkspaceImportsAction({ yes: true, isFix: true }, { logger })
    expect(logger.info).toHaveBeenLastCalledWith('1 import fixed.')

    fs.writeFileSync(filepath, '')
    vi.mocked(getWorkspaceSelfImports).mockReturnValueOnce([first])
    await expect(fixWorkspaceImportsAction({ yes: true, isFix: true }, { logger })).rejects.toThrow(
      `Could not fix 1 import: ${filepath}`
    )
  })
})
