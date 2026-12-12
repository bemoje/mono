import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { pathToFileURL } from 'node:url'
import { runDlx } from '@bemoje/run/runDlx'
import { runFile } from '@bemoje/run/runFile'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import { runRepoProgram } from '../runRepoProgram'
import upath from 'upath'
import { vi } from 'vitest'

// The functions of `@bemoje/run`, asked what they were given: the programs themselves are not started
const ran = { exitCode: 0 }
vi.mock('@bemoje/run/runProgram', () => {
  return {
    runProgram: vi.fn(async () => {
      return ran
    }),
  }
})
vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return ran
    }),
  }
})
vi.mock('@bemoje/run/runDlx', () => {
  return {
    runDlx: vi.fn(async () => {
      return ran
    }),
  }
})
vi.mock('@bemoje/run/runFile', () => {
  return {
    runFile: vi.fn(async () => {
      return ran
    }),
  }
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
  beforeEach(() => {
    return vi.clearAllMocks()
  })
  afterAll(() => {
    return fs.removeSync(base)
  })

  it('should start each program as the repo declares it, the declared arguments first', async () => {
    const cwd = upath.join(declared, 'libs', 'a')
    expect(await runRepoProgram('editor', ['file.ts'], { cwd })).toBe(ran)
    expect(runProgram).toHaveBeenLastCalledWith('idea', ['--wait', 'file.ts'], { cwd })
    await runRepoProgram('npm', ['view', 'x'], { cwd })
    expect(runNpmBin).toHaveBeenLastCalledWith('npm', ['view', 'x'], { cwd, of: 'npm-cli' })
    await runRepoProgram('prettier', ['--check', '.'], { cwd, reject: false })
    expect(runDlx).toHaveBeenLastCalledWith('prettier@3', ['--log-level', 'warn', '--check', '.'], {
      cwd,
      reject: false,
      bin: 'prettier',
    })
    await runRepoProgram('tsup', [], { cwd: pathToFileURL(cwd) })
    expect(runFile).toHaveBeenLastCalledWith(upath.join(declared, 'scripts/tsup.ts'), [], {
      cwd: pathToFileURL(cwd),
    })
  })

  it('should start the built-in way each program the repo does not declare, or that it cannot take', async () => {
    await runRepoProgram('publint', ['--strict'], { cwd: declared })
    expect(runDlx).toHaveBeenLastCalledWith('publint', ['--strict'], { cwd: declared, bin: 'publint' })
    await runRepoProgram('changeset', ['status'], { cwd: plain })
    expect(runNpmBin).toHaveBeenLastCalledWith('changeset', ['status'], { cwd: plain, of: '@changesets/cli' })
    await runRepoProgram('editor', ['file.ts'], { cwd: plain })
    expect(runProgram).toHaveBeenLastCalledWith('code', ['file.ts'], { cwd: plain })
  })

  it('should start every program the built-in way outside a repo, and run where this process runs by default', async () => {
    await runRepoProgram('npm', ['view', 'x'], { cwd: outside })
    expect(runProgram).toHaveBeenLastCalledWith('npm', ['view', 'x'], { cwd: outside })
    await runRepoProgram('tsup')
    expect(runNpmBin).toHaveBeenLastCalledWith('tsup', [], { of: 'tsup' })
  })
})
