import type { RecordingContext } from '../../src/commands/recordingContext'
import { closeWorkOrTask } from '../../src/commands/closeCommands'
import { describe } from 'vitest'
import { dropQueued } from '../../src/commands/queueCommands'
import { expect } from 'vitest'
import { gitSaying } from '../helpers/fixtures'
import { holdWorkOrTask } from '../../src/commands/holdCommands'
import { it } from 'vitest'
import { messageOf } from '../helpers/assertions'
import { newEvent } from '../helpers/fixtures'
import { queueItem } from '../../src/commands/queueCommands'
import { queuedItemsOf } from '../../src/queue/queuedItems'
import { readEvents } from '../../src/database/eventsTable'
import { startItem } from '../../src/commands/startCommand'
import { useTempRepo } from '../helpers/tempRepo'
import { waitingQueuedItems } from '../../src/queue/queuedItems'
import { withoutLongClosed } from '../../src/events/eventRetention'
import { WRITTEN_AT } from '../helpers/fixtures'
import { writeEvents } from '../helpers/tempRepo'

const repo = useTempRepo()
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

const context = (): RecordingContext => {
  return { mainCheckout: repo.path, events: readEvents(repo.path), by: 'lead' }
}
const start = (name: string, as?: string) => {
  return startItem(context(), { name, ...(as ? { as } : {}) }, gitSaying())
}
const eventsAfterAWeek = () => {
  return withoutLongClosed(readEvents(repo.path), Date.now() + WEEK_MS + 1000)
}

// Of before: a task is read, held, started and closed, and none is opened
const writeTask = (handle: string) => {
  writeEvents(repo.path, WRITTEN_AT, newEvent('task-opened', { task: handle, title: handle }))
}

describe(startItem.name, () => {
  it('should take a queued item through its start and its tie to a work, and close it with that work', () => {
    const { handle } = queueItem(context(), { title: 'New command', start: ' /work a new command ' })
    expect(handle).toBe('b-1-new-command')
    expect(start('b-1')).toContain('  /work a new command')
    // The words again, and no second start
    expect(start('b-1')).toContain('  /work a new command')
    expect(readEvents(repo.path)).toHaveLength(2)
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-1-a-new-command', title: 'x' }))
    start('b-1', 'w-1')
    expect(waitingQueuedItems(readEvents(repo.path))).toEqual([])
    const became = { handle, became: 'w-1-a-new-command' }
    expect(queuedItemsOf(readEvents(repo.path))).toEqual([expect.objectContaining(became)])
    expect(queuedItemsOf(readEvents(repo.path))[0]).not.toHaveProperty('closed')
    expect(messageOf(dropQueued, context(), handle)).not.toBe('')
    closeWorkOrTask(context(), { name: 'w-1', outcome: 'done' })
    expect(queuedItemsOf(readEvents(repo.path))[0]?.closed).toBeDefined()
    expect(eventsAfterAWeek()).toEqual([])
  })

  it('should leave nothing of a dropped item a week after, and keep one that still waits', () => {
    queueItem(context(), { title: 'Gone', start: 'x' })
    start('b-1')
    dropQueued(context(), 'b-1')
    expect(waitingQueuedItems(readEvents(repo.path))).toEqual([])
    const waiting = queueItem(context(), { title: 'Waits', start: 'x' })
    expect(waiting.handle).toBe('b-2-waits')
    expect(eventsAfterAWeek()).toMatchObject([{ type: 'queued', queued: 'b-2-waits' }])
  })

  it('should end a hold, and refuse what is not held, and to tie a work or a task', () => {
    writeTask('t-1-fix')
    expect(messageOf(start, 't-1')).toBe('t-1-fix is not on hold')
    holdWorkOrTask(context(), 't-1', { until: 'later', starts: 'on-word' })
    expect(messageOf(start, 't-1', 't-1')).toContain('--as is for a queued item')
    start('t-1')
    expect(messageOf(start, 't-1')).toBe('t-1-fix is not on hold')
  })
})

describe(holdWorkOrTask.name, () => {
  it('should refuse a hold that would never come due as asked', () => {
    writeTask('t-1-fix')
    const hold = (until: string, starts: 'itself' | 'on-word') => {
      return messageOf(holdWorkOrTask, context(), 't-1', { until, starts })
    }
    expect(hold('2026-02-30', 'on-word')).toContain('begins with a date that is none')
    expect(hold('the release', 'itself')).toContain('never starts itself')
    expect(hold('2026-02-28, or the release', 'itself')).toBe('')
  })
})
