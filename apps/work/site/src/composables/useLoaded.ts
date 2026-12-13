/** One text fetched on request, as a plain state; a fetch that is replaced or outlived by its component is given up. */
import { ApiError } from '../api/workApi'
import type { Ref } from 'vue'
import { onBeforeUnmount } from 'vue'
import { shallowRef } from 'vue'

const TIMEOUT_MS = 10_000

export type Loaded<Value> =
  | { readonly state: 'idle' }
  | { readonly state: 'loading' }
  | { readonly state: 'ready'; readonly value: Value }
  | { readonly state: 'failed'; readonly said: string }

function failureWords(thrown: unknown): string {
  if (thrown instanceof ApiError) {
    return thrown.message
  }
  return thrown instanceof DOMException && thrown.name === 'TimeoutError'
    ? `the server did not answer in ${TIMEOUT_MS / 1000} s`
    : 'the server does not answer'
}

/**
 * `load` fetches one value; a later `load`, or the component going away, aborts the one before, so an answer that
 * comes late never shows: not for another row, and not for another try.
 */
export function useLoaded<Value>(): {
  loaded: Ref<Loaded<Value>>
  load: (fetch: (signal: AbortSignal) => Promise<Value>) => void
} {
  const loaded = shallowRef<Loaded<Value>>({ state: 'idle' })
  let current: AbortController | undefined
  onBeforeUnmount(() => {
    current?.abort()
    current = undefined
  })
  return {
    loaded,
    load(fetch) {
      current?.abort()
      const own = new AbortController()
      current = own
      loaded.value = { state: 'loading' }
      fetch(AbortSignal.any([own.signal, AbortSignal.timeout(TIMEOUT_MS)])).then(
        (value) => {
          if (current === own) {
            loaded.value = { state: 'ready', value }
          }
        },
        (thrown: unknown) => {
          if (current === own) {
            loaded.value = { state: 'failed', said: failureWords(thrown) }
          }
        }
      )
    },
  }
}
