/**
 * The server's word that what the site shows has changed (`/api/changes`). Read with `fetch`, not `EventSource`,
 * which cannot send the token in a header.
 */
import { isRequestFailure } from './requestFailure'
import { isRestartedStatus } from './ApiError'
import { toError } from '@bemoje/object/toError'
import { requestWithToken } from './workApi'

export type ChangeHandlers = {
  /** What the site shows may have changed: a change, or the stream ended or came back, so changes were missed. */
  readonly onChange: () => void
  /** The server refused the token: it was started again. The stream is not opened again. */
  readonly onRefused: () => void
}

/** How a stream opened once ended: refused, never opened, or read until it ended or broke. */
type StreamEnd = 'refused' | 'unopened' | 'ended'

const REOPEN_MS = 2000
/** Messages of the stream are parted by a blank line. */
const MESSAGE_END = '\n\n'

/**
 * Follows the server's changes until the returned function is called: opened again 2 s after it ends. A handler that
 * throws is reported, and the changes are followed on.
 */
export function followChanges(handlers: ChangeHandlers): () => void {
  const stopper = new AbortController()
  const follow = async (): Promise<void> => {
    let isFirstOpen = true
    while (!stopper.signal.aborted) {
      const end = await openOnce(stopper.signal, (data) => {
        // The first `listening` is the page's own start: it asks for its rows by itself
        if (data === 'changed' || (data === 'listening' && !isFirstOpen)) {
          callReporting(handlers.onChange)
        }
      })
      if (end === 'refused') {
        callReporting(handlers.onRefused)
        return
      }
      isFirstOpen = false
      if (end === 'ended' && !stopper.signal.aborted) {
        callReporting(handlers.onChange)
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

/** An error of a handler is the page's, not the stream's: it is reported, and the stream goes on. */
function callReporting(handler: () => void): void {
  try {
    handler()
  } catch (error) {
    console.error('A handler of the change stream failed:', error)
  }
}

/**
 * Opens the stream once and gives the data of each message to `onMessage` until it ends. A request or a read that
 * fails ends it; an error of `onMessage` is no failure of the stream, and is thrown.
 */
async function openOnce(signal: AbortSignal, onMessage: (data: string) => void): Promise<StreamEnd> {
  const response = await requestWithToken('/api/changes', { signal }).catch(undefinedForFailure)
  if (response && isRestartedStatus(response.status)) {
    return 'refused'
  }
  if (!response?.ok || !response.body) {
    return 'unopened'
  }
  for await (const data of messagesOf(response.body)) {
    onMessage(data)
  }
  return 'ended'
}

/** The data of each message of the stream, until it ends or a read fails. */
async function* messagesOf(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let unread = ''
  for (let chunk = await readOrEnd(reader); !chunk.done; chunk = await readOrEnd(reader)) {
    // A letter may be split between two chunks: the decoder keeps its first bytes for the next
    const messages = (unread + decoder.decode(chunk.value, { stream: true })).split(MESSAGE_END)
    unread = messages.pop() ?? ''
    yield* messages.flatMap(dataLinesOf)
  }
}

/** The next chunk; the end for a read that fails. */
async function readOrEnd(
  reader: ReadableStreamDefaultReader<Uint8Array>
): Promise<ReadableStreamReadResult<Uint8Array>> {
  return (await reader.read().catch(undefinedForFailure)) ?? { done: true, value: undefined }
}

/** Nothing for a request or a read that failed: the server is gone, or the stream was stopped. Another error is thrown. */
function undefinedForFailure(thrown: unknown): undefined {
  if (!isRequestFailure(thrown)) {
    throw toError(thrown)
  }
  return undefined
}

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
