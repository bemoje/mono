import { EventEmitter } from 'node:events'
import { Worker } from 'node:worker_threads'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../../../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import { lintFilesWithEslint } from '../../../src/lib/lint/lintFilesWithEslint'
import { vi } from 'vitest'

vi.mock('node:worker_threads', () => {
  return { Worker: vi.fn() }
})

/** Makes the next worker send the message, fail with the error, or stop with the exit code. */
function nextWorker(event: 'message' | 'error' | 'exit', value: unknown): void {
  vi.mocked(Worker).mockImplementationOnce(function (this: EventEmitter) {
    const worker = new EventEmitter()
    queueMicrotask(() => {
      return worker.emit(event, value)
    })
    return worker
  } as never)
}

describe(lintFilesWithEslint.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should lint the files in a worker without the loader of this process, and give what it reports', async () => {
    const report = { errors: '', warnings: '', errorCount: 0, clean: ['a.ts'], fixed: [] }
    nextWorker('message', report)
    await expect(lintFilesWithEslint(['a.ts'])).resolves.toBe(report)
    const [url, options] = vi.mocked(Worker).mock.calls[0]!
    expect(String(url)).toMatch(/\/lint\/eslintWorker\.ts$/)
    expect(options).toMatchObject({ execArgv: [], workerData: { cwd: getRepoRootDirpath(), files: ['a.ts'] } })
  })

  it('should fail with the error of the worker, as when the config of ESLint does not load', async () => {
    nextWorker('error', new Error('config'))
    await expect(lintFilesWithEslint(['a.ts'])).rejects.toThrow('config')
  })

  it('should fail when the worker stops without a report', async () => {
    nextWorker('exit', 0)
    await expect(lintFilesWithEslint(['a.ts'])).rejects.toThrow('code 0 and no report')
  })
})
