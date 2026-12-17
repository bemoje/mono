import type { Workspace } from '../Workspace'
import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import { runWorkspaceTasks } from '../runWorkspaceTasks'
import { vi } from 'vitest'

const a = createTestWorkspace('@fix/a', 'libs/a')
const b = createTestWorkspace('@fix/b', 'libs/b', { dependencies: { '@fix/a': 'workspace:^' } })
const c = createTestWorkspace('@fix/c', 'libs/c', { peerDependencies: { '@fix/b': 'workspace:^' } })
const d = createTestWorkspace('@fix/d', 'libs/d')
vi.mock('../getWorkspaces')
vi.mocked(getWorkspaces).mockReturnValue([a, b, c, d])
const tick = () => {
  return new Promise((resolve) => {
    return setTimeout(resolve, 5)
  })
}

/** A task that records when each workspace starts and ends, and gives what `outcome` says. */
function recorder(
  outcome: (ws: Workspace) => string = () => {
    return 'ok'
  }
) {
  const events: string[] = []
  let running = 0
  let mostAtOnce = 0
  const task = async (ws: Workspace) => {
    events.push(`start ${ws.name}`)
    mostAtOnce = Math.max(mostAtOnce, ++running)
    await tick()
    running--
    events.push(`end ${ws.name}`)
    const result = outcome(ws)
    if (result === 'throw') {
      throw new Error(`${ws.name} broke`)
    }
    return result
  }
  return {
    task,
    events,
    mostAtOnce: () => {
      return mostAtOnce
    },
  }
}

describe(runWorkspaceTasks.name, () => {
  it('should run the task of every workspace and give each result, in the order of the workspaces', async () => {
    const { task } = recorder((ws) => {
      return `built ${ws.name}`
    })
    expect(await runWorkspaceTasks([a, b], task)).toEqual([
      { workspace: a, state: 'done', result: 'built @fix/a' },
      { workspace: b, state: 'done', result: 'built @fix/b' },
    ])
  })

  it('should run up to 10 at a time by default, or as many as concurrency says, in any order', async () => {
    const many = Array.from({ length: 12 }, (_, i) => {
      return createTestWorkspace(`@fix/w${i}`, `libs/w${i}`)
    })
    const first = recorder()
    await runWorkspaceTasks(many, first.task)
    expect(first.mostAtOnce()).toBe(10)

    const second = recorder()
    await runWorkspaceTasks([a, b, c, d], second.task, { concurrency: 2 })
    expect(second.mostAtOnce()).toBe(2)
  })

  it('should go on with the others when one fails: by throwing, or by a result that counts as a failure', async () => {
    const { task } = recorder((ws) => {
      return ws === a ? 'throw' : ws === c ? 'failed' : 'ok'
    })
    const reports = await runWorkspaceTasks([a, b, c, d], task, {
      isFailure: (result) => {
        return result === 'failed'
      },
    })
    expect(
      reports.map((report) => {
        return [report.workspace.name, report.state]
      })
    ).toEqual([
      ['@fix/a', 'failed'],
      ['@fix/b', 'done'],
      ['@fix/c', 'failed'],
      ['@fix/d', 'done'],
    ])
    expect(reports[0]).toMatchObject({ error: new Error('@fix/a broke') })
    expect(reports[2]).toMatchObject({ result: 'failed' })
  })

  it('should start a workspace only when the given ones it depends on are done, however deep, when asked to', async () => {
    const { task, events } = recorder()
    await runWorkspaceTasks([c, a], task, { dependenciesFirst: true })
    expect(events).toEqual(['start @fix/a', 'end @fix/a', 'start @fix/c', 'end @fix/c'])
  })

  it('should not wait on a dependency that is not given', async () => {
    const { task, events } = recorder()
    await runWorkspaceTasks([c, d], task, { dependenciesFirst: true })
    expect(events.slice(0, 2)).toEqual(['start @fix/c', 'start @fix/d'])
  })

  it('should start nothing new after a failure when asked to stop, and say why the rest did not start', async () => {
    const { task, events } = recorder((ws) => {
      return ws === a ? 'throw' : 'ok'
    })
    const reports = await runWorkspaceTasks([a, b, d], task, {
      concurrency: 1,
      stopAfterFailure: true,
    })
    expect(events).toEqual(['start @fix/a', 'end @fix/a'])
    expect(
      reports.map((report) => {
        return report.state
      })
    ).toEqual(['failed', 'not started', 'not started'])
    expect(reports[1]).toMatchObject({ reason: 'the run stopped: @fix/a failed' })
  })

  it('should not start what depends on one that failed', async () => {
    const { task } = recorder((ws) => {
      return ws === a ? 'throw' : 'ok'
    })
    const reports = await runWorkspaceTasks([a, b, d], task, { dependenciesFirst: true })
    expect(
      reports.map((report) => {
        return report.state
      })
    ).toEqual(['failed', 'not started', 'done'])
    expect(reports[1]).toMatchObject({ reason: '@fix/a failed' })
  })

  it('should give nothing for no workspaces', async () => {
    expect(await runWorkspaceTasks([], recorder().task)).toEqual([])
  })
})
