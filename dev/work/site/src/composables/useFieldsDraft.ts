/** Fields the owner fills in, kept as one draft by its key. */
import type { UnwrapNestedRefs } from 'vue'
import { drafts } from '../stores/draftState'
import { reactive } from 'vue'
import { watch } from 'vue'

/**
 * The fields of the draft of `key`, as `parseDraft` reads it back, else `start`: each change is kept, and fields
 * that are `start` again are no draft.
 */
export function useFieldsDraft<Fields extends object>(
  key: string,
  start: Fields,
  parseDraft: (text: string | undefined) => Fields | undefined
): UnwrapNestedRefs<Fields> {
  const startText = JSON.stringify(start)
  // A copy of the start: the fields are typed into, and the start stays as it was
  const fields = reactive(parseDraft(drafts[key]) ?? (JSON.parse(startText) as Fields))
  watch(
    fields,
    () => {
      const text = JSON.stringify(fields)
      if (text === startText) {
        delete drafts[key]
      } else {
        drafts[key] = text
      }
    },
    { deep: true }
  )
  return fields
}
