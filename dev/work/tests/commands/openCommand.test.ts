import type { OpenOptions } from '../../src/commands/openCommand'
import type { RecordingContext } from '../../src/commands/recordingContext'
import { OPEN_HOW } from '../helpers/fixtures'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { initGitRepo } from '../helpers/gitRepo'
import { it } from 'vitest'
import { openWork } from '../../src/commands/openCommand'
import path from 'node:path'
import { readDefinition } from '../../src/works/workDefinition'
import { readEvents } from '../../src/database/eventsTable'
import { useTempRepo } from '../helpers/tempRepo'
import { worksOf } from '../../src/works/works'

const repo = useTempRepo()

const context = (): RecordingContext => {
  return { mainCheckout: repo.path, events: readEvents(repo.path), by: 'lead' }
}
const asked = { title: 'Fix the typo', text: 'It says "teh".', model: 'sonnet' }

describe(openWork.name, () => {
  it('should open no work, and take no number, for a --from that names nothing', async () => {
    await expect(openWork(context(), { ...asked, from: 'w-9' }, OPEN_HOW)).rejects.toThrow(
      '--from "w-9" names no work'
    )

    expect(readEvents(repo.path)).toEqual([])
    await expect(openWork(context(), asked, OPEN_HOW)).resolves.toMatchObject({ number: 1 })
  })

  it('should make of a title, a text and a model a spec with exactly one build', async () => {
    const work = await openWork(context(), asked, OPEN_HOW)

    const spec = fs.readFileSync(path.join(repo.path, work.directory, 'spec.md'), 'utf8')
    expect(work).toMatchObject({ handle: 'w-1-fix-the-typo', title: 'Fix the typo' })
    expect(spec).toContain('# Fix the typo\n\nIt says "teh".\n')
    expect(readDefinition(spec)).toEqual({
      definition: { subtasks: [{ n: 1, title: 'Build', kind: 'build', model: 'sonnet' }] },
    })
  })

  it('should refuse a model that is none and a text with a subtask line of its own, and take no number', async () => {
    const refused: [OpenOptions, string][] = [
      [{ ...asked, model: 'the best one' }, 'has no model'],
      [{ ...asked, text: '### Subtask 1: Mine (build, opus)' }, 'cannot be opened by its text'],
    ]
    for (const [options, why] of refused) {
      await expect(openWork(context(), options, OPEN_HOW)).rejects.toThrow(why)
    }
    expect(readEvents(repo.path)).toEqual([])

    await expect(openWork(context(), asked, OPEN_HOW)).resolves.toMatchObject({ number: 1 })
  })

  it('should open nothing, and take the worktree back, when the install fails', { timeout: 60_000 }, async () => {
    const { run, git } = initGitRepo(repo.path)
    const installFails = () => {
      return Promise.resolve({ exitCode: 1, output: 'no such package' })
    }

    const opening = openWork(context(), asked, { ...OPEN_HOW, run, runYarn: installFails })

    await expect(opening).rejects.toThrow('so no work is opened:\nno such package')
    expect(worksOf(readEvents(repo.path))).toEqual([])
    expect(git('worktree', 'list', '--porcelain').match(/^worktree /gm)).toHaveLength(1)
    expect(git('for-each-ref', '--format=%(refname)', 'refs/heads')).toBe('refs/heads/dev')
    expect(fs.existsSync(path.join(repo.path, '.claude', 'worktrees', 'w-1-fix-the-typo'))).toBe(false)
  })
})
