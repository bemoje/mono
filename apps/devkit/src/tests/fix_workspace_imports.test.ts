import type { Logger } from '@bemoje/node/Logger'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixWorkspaceImports } from '../commands/fix_workspace_imports'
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

describe(fixWorkspaceImports.name, () => {
  let dir: string
  let filepath: string
  /** The file, from the root, as every path is printed. */
  let file: string
  let logger: Logger

  beforeEach(() => {
    // A lib with self-imports in a nested file, a self-import by subpath, and the name in a string
    dir = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-workspace-imports-'))))
    filepath = upath.join(dir, 'src/nested/self.ts')
    file = upath.relative(upath.dirname(dir), filepath)
    fs.outputFileSync(upath.join(dir, 'src/one.ts'), 'export const one = 1\n')
    fs.outputFileSync(upath.join(dir, 'src/two.ts'), 'export const two = 2\n')
    fs.outputFileSync(upath.join(dir, 'src/index.ts'), "export * from './one'\nexport * from './two'\n")
    fs.outputFileSync(filepath, SELF)
    const workspace = new Workspace({ path: dir, root: upath.dirname(dir), packageJson: { name: '@fix/a' } })
    vi.mocked(getWorkspaces).mockReturnValue([workspace])
    logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger
  })
  afterEach(() => {
    fs.removeSync(dir)
  })

  it('should replace only the specifier of each self-import, where the parser found it, name each, and say how many', async () => {
    await fixWorkspaceImports({ isFix: true }, { logger })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(FIXED)
    expect(logger.info).toHaveBeenCalledWith(`${file}: replace '@fix/a' with '../one'`)
    expect(logger.info).toHaveBeenLastCalledWith('6 imports fixed.')
  })

  it('should change nothing on a second run', async () => {
    await fixWorkspaceImports({ isFix: true }, { logger })
    await fixWorkspaceImports({ isFix: true }, { logger })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(FIXED)
    expect(logger.info).toHaveBeenLastCalledWith('0 imports fixed.')
  })

  it('should fail, and leave the file as it is, when an import is no longer where it was', async () => {
    const found = getWorkspaceSelfImports(vi.mocked(getWorkspaces)()[0])
    fs.writeFileSync(filepath, `// A line more\n${SELF}`)
    vi.mocked(getWorkspaceSelfImports).mockReturnValueOnce(found)
    await expect(fixWorkspaceImports({ isFix: true }, { logger })).rejects.toThrow(
      `Could not fix 6 imports: ${filepath}`
    )
    expect(logger.error).toHaveBeenCalledWith(`Failed to fix import in ${filepath}`)
    expect(fs.readFileSync(filepath, 'utf8')).toBe(`// A line more\n${SELF}`)
  })

  it('should only check without isFix: write nothing, and fail once naming every import to fix', async () => {
    await expect(fixWorkspaceImports({ isFix: false }, { logger })).rejects.toMatchObject({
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
    expect(logger.info).not.toHaveBeenCalled()
    // Printed too: the summary of a run shows the first line of the message only
    expect(vi.mocked(logger.error).mock.calls).toHaveLength(6)
    expect(logger.error).toHaveBeenCalledWith(`${file}: replace '@fix/a' with '../one'`)

    await fixWorkspaceImports({ isFix: true }, { logger })
    await expect(fixWorkspaceImports({ isFix: false }, { logger })).resolves.toBeUndefined()
  })

  it('should say "import" for one', async () => {
    const [first] = getWorkspaceSelfImports(vi.mocked(getWorkspaces)()[0])
    vi.mocked(getWorkspaceSelfImports).mockReturnValueOnce([first])
    await fixWorkspaceImports({ isFix: true }, { logger })
    expect(logger.info).toHaveBeenLastCalledWith('1 import fixed.')

    fs.writeFileSync(filepath, '')
    vi.mocked(getWorkspaceSelfImports).mockReturnValueOnce([first])
    await expect(fixWorkspaceImports({ isFix: true }, { logger })).rejects.toThrow(
      `Could not fix 1 import: ${filepath}`
    )
  })
})
