/**
 * The server's word that what the site shows has changed (`/api/changes`). Read with `fetch`, not `EventSource`,
 * which cannot send the token in a header.
 */
import { requestWithToken } from './workApi'

export type ChangeHandlers = {
  /** What the site shows may have changed: a change, or the stream ended or came back, so changes were missed. */
  readonly onChange: () => void
  /** The server refused the token: it was started again. The stream is not opened again. */
  readonly onRefused: () => void
}

const REOPEN_MS = 2000
const FORBIDDEN = 403
/** Messages of the stream are parted by a blank line. */
const MESSAGE_END = '\n\n'

/** The data lines of one message: `data: changed` gives `changed`. */
function dataLinesOf(message: string): string[] {
  return message
    .split('\n')
    .filter((line) => {
      return line.startsWith('data:')
    })
    .map((line) => {
      return line.slice('data:'.length).trim()
    })
}

/** Reads the stream until it ends, and calls `onMessage` with the data of each message. */
async function readMessages(body: ReadableStream<Uint8Array>, onMessage: (data: string) => void): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let unread = ''
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    // A letter may be split between two chunks: the decoder keeps its first bytes for the next
    const messages = (unread + decoder.decode(chunk.value, { stream: true })).split(MESSAGE_END)
    unread = messages.pop() ?? ''
    for (const data of messages.flatMap(dataLinesOf)) {
      onMessage(data)
    }
  }
}

/** Follows the server's changes until the returned function is called: opened again 2 s after it ends. */
export function followChanges(handlers: ChangeHandlers): () => void {
  const stopper = new AbortController()
  let isFirstOpen = true
  const follow = async (): Promise<void> => {
    while (!stopper.signal.aborted) {
      let wasOpen = false
      try {
        const response = await requestWithToken('/api/changes', { signal: stopper.signal })
        if (response.status === FORBIDDEN) {
          handlers.onRefused()
          return
        }
        if (response.ok && response.body) {
          wasOpen = true
          await readMessages(response.body, (data) => {
            // The first `listening` is the page's own start: it asks for its rows by itself
            if (data === 'changed' || (data === 'listening' && !isFirstOpen)) {
              handlers.onChange()
            }
          })
        }
      } catch {
        // The server is gone or the stream broke: opened again below
      }
      isFirstOpen = false
      if (wasOpen && !stopper.signal.aborted) {
        handlers.onChange()
      }
      await new Promise((resolve) => {
        setTimeout(resolve, REOPEN_MS)
      })
    }
  }
  void follow()
  return () => {
    stopper.abort()
  }
}
