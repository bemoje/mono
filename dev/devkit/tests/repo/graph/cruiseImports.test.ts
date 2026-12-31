import type { CruiseRequest } from '../../../src/repo/graph/CruiseRequest'
import { EventEmitter } from 'node:events'
import { Worker } from 'node:worker_threads'
import { afterEach } from 'vitest'
import { cruiseImports } from '../../../src/repo/graph/cruiseImports'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('node:worker_threads', () => {
  return { Worker: vi.fn() }
})

const REQUEST: Readonly<CruiseRequest> = { entries: ['src/a.ts'], options: { baseDir: '/repo' } }
// What the deepest file that the libs reach takes when none of the code that walks it is optimized
const DEEPEST_FILE_MB = 3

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

describe(cruiseImports.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should give the modules that a worker found, on a stack with room to spare for the deepest file', async () => {
    const modules = [{ source: 'src/a.ts', dependencies: [] }]
    nextWorker('message', modules)
    await expect(cruiseImports(REQUEST)).resolves.toBe(modules)
    const [url, options] = vi.mocked(Worker).mock.calls[0]!
    expect(String(url)).toMatch(/\/graph\/cruiseWorker\.ts$/)
    expect(options).toMatchObject({ execArgv: [], workerData: REQUEST })
    expect(options?.resourceLimits?.stackSizeMb).toBeGreaterThan(10 * DEEPEST_FILE_MB)
  })

  it('should fail with the error of the worker, as when a file cannot be read', async () => {
    nextWorker('error', new Error('ran afoul'))
    await expect(cruiseImports(REQUEST)).rejects.toThrow('ran afoul')
  })

  it('should fail when the worker stops without a result', async () => {
    nextWorker('exit', 0)
    await expect(cruiseImports(REQUEST)).rejects.toThrow('code 0 and no result')
  })
})
