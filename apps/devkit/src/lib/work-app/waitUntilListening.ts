import net from 'net'

const GIVE_UP_AFTER_MS = 60_000
const ASK_EVERY_MS = 250
const ANSWER_WITHIN_MS = 1000

/** Waits until a server of this machine listens on the port: true, or false after a minute. */
export async function waitUntilListening(port: number): Promise<boolean> {
  const giveUp = Date.now() + GIVE_UP_AFTER_MS
  while (!(await isListening(port))) {
    if (Date.now() > giveUp) {
      return false
    }
    await new Promise((resolve) => {
      return setTimeout(resolve, ASK_EVERY_MS).unref()
    })
  }
  return true
}

async function isListening(port: number): Promise<boolean> {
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
    socket.setTimeout(ANSWER_WITHIN_MS, () => {
      return answer(false)
    })
  })
}
