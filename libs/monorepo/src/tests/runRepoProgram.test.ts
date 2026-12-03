import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { pathToFileURL } from 'node:url'
import { run } from '@bemoje/run/run'
import { runRepoProgram } from '../runRepoProgram'
import upath from 'upath'
import { vi } from 'vitest'

// `run`, asked what it was given: the programs themselves are not started
const ran = { exitCode: 0 }
vi.mock('@bemoje/run/run', () => {
  return { run: vi.fn(async () => ran) }
})

const base = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'run-repo-program-')))
const tools = {
  eslint: { files: [], configuredBy: [] },
  prettier: { files: [], configuredBy: [] },
  knip: { files: [], configuredBy: [] },
  typescript: { projects: [], configuredBy: [] },
  vitest: { configuredBy: [], tests: [], coverage: [] },
}
const repoWith = (name: string, programs?: unknown) => {
  const root = upath.join(base, name)
  fs.outputJsonSync(upath.join(root, 'package.json'), { name, workspaces: ['libs/*'] })
  fs.ensureDirSync(upath.join(root, 'libs', 'a'))
  const config = { tags: {}, tools, ...(programs !== undefined && { programs }) }
  fs.outputFileSync(upath.join(root, 'repo.config.ts'), `export default ${JSON.stringify(config)}\n`)
  return root
}
const declared = repoWith('declared', {
  editor: { run: 'program', command: 'idea', args: ['--wait'] },
  npm: { run: 'bin', package: 'npm-cli' },
  prettier: { run: 'package', package: 'prettier@3', args: ['--log-level', 'warn'] },
  tsup: { run: 'ts', file: 'scripts/tsup.ts' },
  publint: { run: 'shell' },
})
const plain = repoWith('plain')
const outside = upath.join(base, 'outside')
fs.ensureDirSync(outside)

describe(runRepoProgram.name, () => {
  beforeEach(() => vi.clearAllMocks())
  afterAll(() => fs.removeSync(base))

  it('should start each program as the repo declares it, the declared arguments first', async () => {
    const cwd = upath.join(declared, 'libs', 'a')
    expect(await runRepoProgram('editor', ['file.ts'], { cwd })).toBe(ran)
    expect(run).toHaveBeenLastCalledWith('idea', ['--wait', 'file.ts'], { cwd })
    await runRepoProgram('npm', ['view', 'x'], { cwd })
    expect(run).toHaveBeenLastCalledWith({ bin: 'npm', of: 'npm-cli' }, ['view', 'x'], { cwd })
    await runRepoProgram('prettier', ['--check', '.'], { cwd, reject: false })
    expect(run).toHaveBeenLastCalledWith(
      { dlx: 'prettier@3', bin: 'prettier' },
      ['--log-level', 'warn', '--check', '.'],
      { cwd, reject: false }
    )
    await runRepoProgram('tsup', [], { cwd: pathToFileURL(cwd) })
    expect(run).toHaveBeenLastCalledWith({ file: upath.join(declared, 'scripts/tsup.ts') }, [], {
      cwd: pathToFileURL(cwd),
    })
  })

  it('should start the built-in way each program the repo does not declare, or that it cannot take', async () => {
    await runRepoProgram('publint', ['--strict'], { cwd: declared })
    expect(run).toHaveBeenLastCalledWith({ dlx: 'publint', bin: 'publint' }, ['--strict'], { cwd: declared })
    await runRepoProgram('changeset', ['status'], { cwd: plain })
    expect(run).toHaveBeenLastCalledWith({ bin: 'changeset', of: '@changesets/cli' }, ['status'], { cwd: plain })
    await runRepoProgram('editor', ['file.ts'], { cwd: plain })
    expect(run).toHaveBeenLastCalledWith('code', ['file.ts'], { cwd: plain })
  })

  it('should start every program the built-in way outside a repo, and run where this process runs by default', async () => {
    await runRepoProgram('npm', ['view', 'x'], { cwd: outside })
    expect(run).toHaveBeenLastCalledWith('npm', ['view', 'x'], { cwd: outside })
    await runRepoProgram('tsup')
    expect(run).toHaveBeenLastCalledWith({ bin: 'tsup', of: 'tsup' }, [], {})
  })
})
