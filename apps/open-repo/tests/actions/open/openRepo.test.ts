import { PassThrough } from 'node:stream'
import type * as Clack from '@clack/prompts'
import { autocomplete } from '@clack/prompts'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { openRepo } from '../../../src/actions/open/openRepo'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runProgram')
vi.mock('@clack/prompts', async (importOriginal) => {
  return { ...(await importOriginal<typeof Clack>()), autocomplete: vi.fn() }
})
const clack = await vi.importActual<typeof Clack>('@clack/prompts')

const root = makeTempDir(['repos/bfind', 'repos/mono', 'repos/monorepo'])
const [bfind, mono, monorepo] = ['bfind', 'mono', 'monorepo'].map((name) => {
  return upath.join(root, 'repos', name)
})
const logger = { log: vi.fn() }

function settings(repoGlobs = [`${root}/repos/*`]) {
  return { repoGlobs, ideLaunchCommand: 'code' }
}

function expectOpened(dirpath: string): void {
  expect(runProgram).toHaveBeenCalledExactlyOnceWith('code', [dirpath], { background: true })
}

/** What the one prompt that was opened got. */
function promptOptions() {
  expect(autocomplete).toHaveBeenCalledOnce()
  const [options] = vi.mocked(autocomplete).mock.calls[0]
  const all = options.options as Clack.Option<string>[]
  return {
    dirpaths: all.map((option) => {
      return option.value
    }),
    typed: options.initialUserInput,
  }
}

describe(openRepo.name, () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('should open the repo that the search picks, without the prompt', async () => {
    await openRepo('mono', settings(), logger)
    expectOpened(mono)
    expect(autocomplete).not.toHaveBeenCalled()
  })

  it('should open the prompt with every repo when there is no search', async () => {
    vi.mocked(autocomplete).mockResolvedValue(bfind)
    await openRepo(undefined, settings(), logger)
    expect(promptOptions()).toEqual({ dirpaths: [bfind, mono, monorepo], typed: '' })
    expectOpened(bfind)
  })

  it('should open the prompt with the search typed when several repos match', async () => {
    vi.mocked(autocomplete).mockResolvedValue(monorepo)
    await openRepo('mon', settings(), logger)
    expect(promptOptions().typed).toBe('mon')
    expectOpened(monorepo)
  })

  it('should say that no repo matches, and open the prompt empty', async () => {
    await openRepo('zzz', settings(), logger)
    expect(logger.log).toHaveBeenCalledExactlyOnceWith('No repo has "zzz" in its name.')
    expect(promptOptions()).toEqual({ dirpaths: [bfind, mono, monorepo], typed: '' })
  })

  it('should say to run orepo config edit, with an example, for an empty list of globs', async () => {
    await openRepo('mono', settings([]), logger)
    expect(logger.log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('Run "orepo config edit"'))
    expect(logger.log).toHaveBeenCalledWith(
      expect.stringContaining('"defaults": { "open-repo open": { "repoGlobs": ["~/repos/*"] } }')
    )
    expect(autocomplete).not.toHaveBeenCalled()
    expect(runProgram).not.toHaveBeenCalled()
  })

  it('should say the same when none are given', async () => {
    await openRepo('mono', { ideLaunchCommand: 'code' }, logger)
    expect(logger.log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('There are no --repo-globs.'))
  })

  it('should say so when no directory matches the globs', async () => {
    await openRepo(undefined, settings([`${root}/none/*`]), logger)
    expect(logger.log).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('No directory matches the --repo-globs')
    )
    expect(autocomplete).not.toHaveBeenCalled()
    expect(runProgram).not.toHaveBeenCalled()
  })

  it('should open nothing when the prompt is cancelled', async () => {
    // The real prompt, on streams of the test and aborted from the start: what it gives is its own cancel
    vi.mocked(autocomplete).mockImplementation((options) => {
      return clack.autocomplete({
        ...options,
        signal: AbortSignal.abort(),
        input: new PassThrough(),
        output: new PassThrough(),
      })
    })
    await openRepo(undefined, settings(), logger)
    expect(autocomplete).toHaveBeenCalledOnce()
    expect(runProgram).not.toHaveBeenCalled()
  })
})
