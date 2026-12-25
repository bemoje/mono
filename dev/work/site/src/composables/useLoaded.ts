/** One text fetched on request, as a plain state; a fetch that is replaced or outlived by its component is given up. */
import type { Ref } from 'vue'
import { failureWords } from '../api/requestFailure'
import { onBeforeUnmount } from 'vue'
import { shallowRef } from 'vue'

export type Loaded<Value> =
  | { readonly state: 'idle' }
  | { readonly state: 'loading' }
  | { readonly state: 'ready'; readonly value: Value }
  | { readonly state: 'failed'; readonly said: string }

/**
 * `load` fetches one value; a later `load`, or the component going away, aborts the one before, so an answer that
 * comes late never shows: not for another row, and not for another try.
 */
export function useLoaded<Value>(): {
  loaded: Ref<Loaded<Value>>
  load: (fetchValue: (signal: AbortSignal) => Promise<Value>) => void
} {
  const loaded = shallowRef<Loaded<Value>>({ state: 'idle' })
  let current: AbortController | undefined
  onBeforeUnmount(() => {
    current?.abort()
    current = undefined
  })
  return {
    loaded,
    load(fetchValue) {
      current?.abort()
      const own = new AbortController()
      current = own
      loaded.value = { state: 'loading' }
      fetchValue(own.signal).then(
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
