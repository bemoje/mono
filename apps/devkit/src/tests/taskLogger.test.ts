import type { TaskLog } from '@bemoje/tasks/TaskLog'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { taskLogger } from '../lib/taskLogger'

describe(taskLogger.name, () => {
  const printed = () => {
    const lines: string[] = []
    const log: TaskLog = {
      log: (message) => {
        return lines.push(`out: ${message}`)
      },
      error: (message) => {
        return lines.push(`err: ${message}`)
      },
      line: (line, stream) => {
        return lines.push(`${stream}: ${line}`)
      },
    }
    return { lines, logger: taskLogger(log) }
  }

  it('should print what is not a problem to the task log, the arguments formatted as console.log does', () => {
    const { lines, logger } = printed()
    logger.log('a', 1, { b: 2 })
    logger.info('info %s', 'x')
    logger.start('start')
    logger.done('done')
    logger.debug('debug')
    expect(lines).toEqual(['out: a 1 { b: 2 }', 'out: info x', 'out: start', 'out: done', 'out: debug'])
  })

  it('should print warnings and errors as errors of the task', () => {
    const { lines, logger } = printed()
    logger.warn('careful')
    logger.error('broken', 2)
    expect(lines).toEqual(['err: careful', 'err: broken 2'])
  })
})
