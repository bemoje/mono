/** A text the owner types, kept as a draft by its key. */
import type { MaybeRefOrGetter } from 'vue'
import type { WritableComputedRef } from 'vue'
import { computed } from 'vue'
import { drafts } from '../stores/draftState'
import { toValue } from 'vue'

/** The text of the draft of `key`, else `start`: what is typed is kept, and a text that is `start` again is no draft. */
export function useDraftText(key: MaybeRefOrGetter<string>, start = ''): WritableComputedRef<string> {
  return computed({
    get: () => {
      return drafts[toValue(key)] ?? start
    },
    set: (typed: string) => {
      if (typed === start) {
        delete drafts[toValue(key)]
      } else {
        drafts[toValue(key)] = typed
      }
    },
  })
}
