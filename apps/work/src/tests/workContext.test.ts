import type { RunGit } from '../git/runGit'
import { appendEvents } from '../events/eventStore'
import { describe } from 'vitest'
import { endWorkCommand } from '../commands/workContext'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gitThatSays } from './helpers/gatheredFacts'
import { it } from 'vitest'
import { mainCheckout } from '../git/runGit'
import path from 'node:path'
import { useTempDir } from './helpers/useTempDir'
import { workContext } from '../commands/workContext'

/** A git that says where the main checkout's `.git` is, and which checkout `cwd` is in. */
function gitIn(main: string, toplevel: string): RunGit {
  return (args) => {
    return args.includes('--git-common-dir') ? `${path.join(main, '.git')}\n` : `${toplevel}\n`
  }
}

describe(mainCheckout.name, () => {
  it('should be the folder that holds the .git all worktrees share', () => {
    expect(mainCheckout('anywhere', gitIn(path.resolve('/repo'), 'unused'))).toBe(path.resolve('/repo'))
  })
})

describe(workContext.name, () => {
  const main = useTempDir()

  it('should read the events of the main checkout, and say the lead records from it', () => {
    appendEvents(main.path, [{ type: 'note', by: 'lead', text: 'a fact' }])
    const context = workContext(main.path, gitIn(main.path, main.path.toUpperCase()))
    expect(context).toMatchObject({ main: main.path, by: 'lead' })
    expect(context.events).toHaveLength(1)
  })

  it('should say an agent records from a worktree of its own, into the main checkout', () => {
    const worktree = path.join(main.path, '.claude/worktrees/agent-a1')
    expect(workContext(worktree, gitIn(main.path, worktree))).toMatchObject({
      main: main.path,
      by: 'agent',
      events: [],
    })
  })
})

describe(endWorkCommand.name, () => {
  const main = useTempDir()

  it('should make the views, and give no line when nothing needs attention', () => {
    expect(endWorkCommand(main.path, gitThatSays())).toEqual([])
    expect(fs.existsSync(path.join(main.path, '.work/status.md'))).toBe(true)
  })

  it('should give what needs the attention of the lead', () => {
    appendEvents(main.path, [
      { type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' },
      { type: 'agent-joined', by: 'hook', work: 'w-1-laws', agent: 'a1', role: 'reviewer' },
      { type: 'agent-reported', by: 'hook', work: 'w-1-laws', agent: 'a1', did: 'fine' },
    ])
    expect(endWorkCommand(main.path, gitThatSays())).toEqual([
      'Needs your attention (the lead):',
      '- the reviewer a1 of w-1-laws has reported: read its report, and record what follows [w-1-laws]',
    ])
  })

  it('should say why the views were not made, and not fail', () => {
    // A file where the folder of the views would be
    fs.writeFileSync(path.join(main.path, '.work'), 'in the way')
    expect(endWorkCommand(main.path, gitThatSays())[0]).toMatch(/^The views were not made again: /)
  })
})
