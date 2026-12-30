import { CONFIG_FILEPATH } from '../../../src/constants'
import { PassThrough } from 'node:stream'
import type * as Clack from '@clack/prompts'
import { autocomplete } from '@clack/prompts'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { openRepo } from '../../../src/actions/open/openRepo'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('../../helpers/useTempAppData')).useTempAppData()
})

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

function setRepoGlobs(repoGlobs: string[]): void {
  fs.mkdirSync(upath.dirname(CONFIG_FILEPATH), { recursive: true })
  fs.writeFileSync(CONFIG_FILEPATH, JSON.stringify({ repoGlobs }))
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
    setRepoGlobs([`${root}/repos/*`])
  })

  it('should open the repo that the search picks, without the prompt', async () => {
    await openRepo('mono', logger)
    expectOpened(mono)
    expect(autocomplete).not.toHaveBeenCalled()
  })

  it('should open the prompt with every repo when there is no search', async () => {
    vi.mocked(autocomplete).mockResolvedValue(bfind)
    await openRepo(undefined, logger)
    expect(promptOptions()).toEqual({ dirpaths: [bfind, mono, monorepo], typed: '' })
    expectOpened(bfind)
  })

  it('should open the prompt with the search typed when several repos match', async () => {
    vi.mocked(autocomplete).mockResolvedValue(monorepo)
    await openRepo('mon', logger)
    expect(promptOptions().typed).toBe('mon')
    expectOpened(monorepo)
  })

  it('should say that no repo matches, and open the prompt empty', async () => {
    await openRepo('zzz', logger)
    expect(logger.log).toHaveBeenCalledExactlyOnceWith('No repo has "zzz" in its name.')
    expect(promptOptions()).toEqual({ dirpaths: [bfind, mono, monorepo], typed: '' })
  })

  it('should say to run orepo config edit, with an example, for no repoGlobs', async () => {
    setRepoGlobs([])
    await openRepo('mono', logger)
    expect(logger.log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('Run "orepo config edit"'))
    expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('"repoGlobs": ["~/repos/*"]'))
    expect(autocomplete).not.toHaveBeenCalled()
    expect(runProgram).not.toHaveBeenCalled()
  })

  it('should say so when no directory matches the globs', async () => {
    setRepoGlobs([`${root}/none/*`])
    await openRepo(undefined, logger)
    expect(logger.log).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('No directory matches the repoGlobs')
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
    await openRepo(undefined, logger)
    expect(autocomplete).toHaveBeenCalledOnce()
    expect(runProgram).not.toHaveBeenCalled()
  })
})
