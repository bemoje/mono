import net from 'net'
import { openFileWin32 } from '@bemoje/monorepo/openFileWin32'
import { ts } from '../lib/ts'
import { setTimeout as wait } from 'node:timers/promises'

/** Starts the site of the work app and opens it in the browser once it listens. */
export async function startWorkApp(port: number = 5917) {
  return await Promise.all([
    ts('apps/work/src/main.ts', `serve --port ${port}`.split(' '), { stderr: 'inherit', stdout: 'inherit' }),
    waitUntilListening(port).then(async () => {
      await wait(1000)
      return await openFileWin32(`http://127.0.0.1:${port}/`)
    }),
  ])

  async function isListening(port: number) {
    return await new Promise((resolve) => {
      const socket = net.connect({ host: 'localhost', port })
      const answer = (yes: boolean) => {
        return (socket.destroy(), resolve(yes))
      }
      socket.once('connect', () => {
        return answer(true)
      })
      socket.once('error', () => {
        return answer(false)
      })
      socket.setTimeout(1000, () => {
        return answer(false)
      })
    })
  }

  async function waitUntilListening(port: number) {
    const giveUp = Date.now() + 60_000
    while (!(await isListening(port))) {
      if (Date.now() > giveUp) {
        return false
      }
      await new Promise((resolve) => {
        return setTimeout(resolve, 250).unref()
      })
    }
    return true
  }
}
