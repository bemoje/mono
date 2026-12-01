import { PassThrough } from 'stream'
import { Writable } from 'stream'

/**
 * Keys as a terminal sends them, for tests to press in a prompt.
 */
export const KEY = { down: '\u001B[B', enter: '\r' } as const

/**
 * Creates the streams to run a prompt on in a test, in place of a terminal.
 *
 * - `stdin` and `stdout` are the streams to give to the prompt.
 * - `press` sends keys to the prompt, and resolves when the prompt has handled them.
 * - `output` returns everything the prompt has written so far.
 */
export function createTestTerminal() {
  const written: string[] = []
  const stdin = new PassThrough()
  const stdout = new Writable({
    write(chunk, _encoding, callback) {
      written.push(String(chunk))
      callback()
    },
  })

  // A prompt reads its keys and filters its choices without waiting for a timer or for I/O, so all of that is done
  // by the time a callback of `setImmediate` runs.
  const settle = () => new Promise((resolve) => setImmediate(resolve))

  const press = async (keys: string) => {
    // The prompt first finishes what it is doing, such as listing its choices when it starts.
    await settle()
    stdin.write(keys)
    await settle()
  }

  return { stdin, stdout, press, output: () => written.join('') }
}
