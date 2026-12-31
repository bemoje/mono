import type { ReportDefinition } from '@bemoje/devkit/src/lib/report/ReportDefinition'
import type { StoredReport } from '@bemoje/devkit/src/lib/report/StoredReport'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isReportStale } from '../../src/reports/isReportStale'
import { it } from 'vitest'

const NOW_STATE: Readonly<Record<'tree' | 'commit' | 'ignored', string>> = { tree: 't', commit: 'c', ignored: 'i' }
const LOOKED = { state: NOW_STATE, at: Date.parse('2026-12-30T12:00:00Z') } as const

const definitionOf = (extra: Partial<ReportDefinition> = {}): ReportDefinition => {
  return { name: 'tags', title: 'Tags', kind: 'stored', columns: [], ...extra }
}

const storedOf = (extra: Partial<typeof NOW_STATE & { madeAt: string }> = {}): StoredReport => {
  const head = { name: 'tags', title: 'Tags', madeAt: '2026-12-30T11:00:00Z', tookMs: 1 }
  return { ...head, ...NOW_STATE, rows: [], ...extra }
}

describe(isReportStale.name, () => {
  it('should say that a report of another tree is stale, and one of the tree now is not', () => {
    expect(isReportStale(definitionOf(), storedOf({ tree: 'old' }), LOOKED)).toBe(true)
    expect(isReportStale(definitionOf(), storedOf(), LOOKED)).toBe(false)
  })

  it('should say that a report is stale by the commit or the ignored inputs only when it reads them', () => {
    const isStale = (staleWith: ReportDefinition['staleWith'], part: 'commit' | 'ignored') => {
      return isReportStale(definitionOf({ staleWith }), storedOf({ [part]: 'old' }), LOOKED)
    }
    expect([isStale(undefined, 'commit'), isStale(undefined, 'ignored')]).toEqual([false, false])
    expect([isStale(['commit'], 'commit'), isStale(['commit'], 'ignored')]).toEqual([true, false])
    expect([isStale(['ignored'], 'commit'), isStale(['ignored'], 'ignored')]).toEqual([false, true])
  })

  it('should never say that a slow report is stale', () => {
    const slow = definitionOf({ kind: 'slow', staleWith: ['commit', 'ignored'] })
    const old = storedOf({ tree: 'old', commit: 'old', ignored: 'old' })
    expect(isReportStale(slow, old, LOOKED)).toBe(false)
  })

  it('should not say that a report made since the look is stale', () => {
    const madeAt = (time: string) => {
      return isReportStale(definitionOf(), storedOf({ tree: 'newer', madeAt: time }), LOOKED)
    }
    expect([madeAt('2026-12-30T12:00:00.000Z'), madeAt('2026-12-30T12:00:01Z')]).toEqual([false, false])
    expect(madeAt('2026-12-30T11:59:59.999Z')).toBe(true)
  })
})
