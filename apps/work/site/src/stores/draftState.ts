/**
 * What the owner typed in a form and did not send, by what it is for (`answer/Q21`): kept for the session in
 * `sessionStorage`, through a reload and `clearFiltersAndSelection`, which never touches it. A form deletes its own
 * once it is sent.
 */
import { reactive } from 'vue'
import { readStoredStrings } from '../utils/storage'
import { watch } from 'vue'
import { writeStored } from '../utils/storage'

const DRAFTS_STORAGE_KEY = 'work-drafts'

/** The drafts, by key. */
export const drafts = reactive<Record<string, string>>(readStoredStrings('sessionStorage', DRAFTS_STORAGE_KEY))

watch(drafts, () => {
  writeStored('sessionStorage', DRAFTS_STORAGE_KEY, JSON.stringify(drafts))
})

/** The draft that is the title of the piece the Open a piece form opens: Search or do fills it. */
export const OPEN_PIECE_DRAFT = 'open/piece'

/** The key of the words of an answer to the row named `name` (`Q21`). */
export function answerDraftKey(name: string): string {
  return `answer/${name}`
}

/** The key of the option chosen in an answer to the row named `name` (`Q21`). */
export function choiceDraftKey(name: string): string {
  return `choice/${name}`
}
