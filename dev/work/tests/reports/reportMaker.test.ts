import type { RunDevkit } from '../../src/reports/runDevkit'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { reportMaker } from '../../src/reports/reportMaker'
import { vi } from 'vitest'

/** A maker whose devkit runs until a test ends it, or it is stopped; no process is started. */
function makerWithRuns() {
  const runs: { readonly names: readonly string[]; readonly end: () => void }[] = []
  const written = new Set<string>()
  const runDevkit: RunDevkit = (args, how) => {
    return new Promise((resolve) => {
      const end = () => {
        resolve({ isFailed: false, stdout: '', stderr: '' })
      }
      how?.stop?.addEventListener('abort', end)
      // The first two arguments are `report write`
      runs.push({ names: args.slice(2), end })
    })
  }
  const maker = reportMaker(runDevkit, (name) => {
    return written.has(name)
  })
  const make = (names: readonly string[], isNext = false) => {
    maker.make({ names, stateKey: 'now', isNext })
  }

  // Ends the run of that place with all it was to write written, and gives the
  // names of the run that starts next
  async function endAndNext(place: number): Promise<readonly string[] | undefined> {
    for (const name of runs[place]?.names ?? []) {
      written.add(name)
    }
    runs[place]?.end()
    await vi.waitFor(() => {
      expect(runs.length).toBeGreaterThan(place + 1)
    })
    return runs[place + 1]?.names
  }

  return { maker, make, runs, written, endAndNext }
}

describe(reportMaker.name, () => {
  it('should run one making at a time, the next when it has ended', async () => {
    const { make, runs, endAndNext } = makerWithRuns()
    make(['tags'])
    make(['tools'])
    expect(runs).toHaveLength(1)
    expect(await endAndNext(0)).toEqual(['tools'])
  })

  it('should not queue again a report that waits or is being made', async () => {
    const { maker, make, runs, written, endAndNext } = makerWithRuns()
    make(['tags', 'tools'])
    make(['tags', 'tools', 'workspaces'])
    make(['workspaces'])
    expect(await endAndNext(0)).toEqual(['workspaces'])
    written.add('workspaces')
    runs[1]?.end()
    await vi.waitFor(() => {
      expect(maker.revision()).toBe(4)
    })
    expect(runs).toHaveLength(2)
  })

  it('should stop a making of many for a report that goes next, and make the rest of it last', async () => {
    const { maker, make, runs, written, endAndNext } = makerWithRuns()
    make(['tags', 'tools', 'workspaces'])
    make(['packages'])
    written.add('tags')
    make(['builds'], true)
    await vi.waitFor(() => {
      expect(runs).toHaveLength(2)
    })
    expect(runs[1]?.names).toEqual(['builds'])
    expect([maker.unwrittenOf('tools'), maker.isBeingMade('tools')]).toEqual([undefined, true])
    expect(await endAndNext(1)).toEqual(['packages'])
    expect(await endAndNext(2)).toEqual(['tools', 'workspaces'])
  })
})
