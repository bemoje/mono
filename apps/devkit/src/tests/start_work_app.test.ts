import { EventEmitter } from 'node:events'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import net from 'node:net'
import { openFileWin32 } from '@bemoje/monorepo/openFileWin32'
import { startWorkApp } from '../commands/start_work_app'
import { ts } from '../lib/ts'
import { vi } from 'vitest'

vi.mock('../lib/ts', () => {
  return { ts: vi.fn() }
})
vi.mock('@bemoje/monorepo/openFileWin32', () => {
  return { openFileWin32: vi.fn() }
})

describe(startWorkApp.name, () => {
  const servers: net.Server[] = []
  afterEach(() => {
    vi.restoreAllMocks()
    vi.mocked(ts).mockReset()
    vi.mocked(openFileWin32).mockReset()
    for (const server of servers.splice(0)) {
      server.close()
    }
  })

  const listenOn = async (port: number): Promise<net.Server> => {
    const server = net.createServer()
    servers.push(server)
    await new Promise<void>((resolve) => {
      return server.listen(port, resolve)
    })
    return server
  }
  const freePort = async (): Promise<number> => {
    const server = await listenOn(0)
    const { port } = server.address() as net.AddressInfo
    await new Promise((resolve) => {
      return server.close(resolve)
    })
    return port
  }

  it('should serve the work app on the port and open the site once it listens', async () => {
    const port = await freePort()
    let wasListeningWhenOpened: boolean | undefined
    let server: net.Server | undefined
    // The site comes up a little after the start, as it does for a real server
    // The result of the run is not used: the cast says so
    vi.mocked(ts).mockImplementation((async () => {
      setTimeout(() => {
        void listenOn(port).then((listening) => {
          server = listening
        })
      }, 100).unref()
    }) as never)
    vi.mocked(openFileWin32).mockImplementation((async () => {
      wasListeningWhenOpened = server?.listening
    }) as never)

    await startWorkApp(port)

    expect(ts).toHaveBeenCalledWith('apps/work/src/main.ts', ['serve', '--port', String(port)], {
      stderr: 'inherit',
      stdout: 'inherit',
    })
    expect(openFileWin32).toHaveBeenCalledExactlyOnceWith(`http://127.0.0.1:${port}/`)
    expect(wasListeningWhenOpened).toBe(true)
  })

  it('should stop waiting for a listener after 60 seconds', async () => {
    const port = await freePort()
    const start = Date.now()
    const now = vi.spyOn(Date, 'now')
    now.mockReturnValueOnce(start).mockReturnValue(start + 60_001)

    await startWorkApp(port)

    expect(ts).toHaveBeenCalledTimes(1)
    expect(now.mock.calls.length).toBeLessThan(10)
  })
  it('should count a listener that does not answer within a second as none', async () => {
    const port = await freePort()
    const socket = Object.assign(new EventEmitter(), {
      destroy: vi.fn(),
      setTimeout: vi.fn((_ms: number, onTimeout: () => void) => {
        return setImmediate(onTimeout)
      }),
    })
    vi.spyOn(net, 'connect').mockReturnValue(socket as unknown as net.Socket)
    const start = Date.now()
    vi.spyOn(Date, 'now')
      .mockReturnValueOnce(start)
      .mockReturnValue(start + 60_001)

    await startWorkApp(port)

    expect(socket.setTimeout).toHaveBeenCalledExactlyOnceWith(1000, expect.any(Function))
    expect(socket.destroy).toHaveBeenCalledTimes(1)
  })
})
