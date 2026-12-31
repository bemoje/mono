import { ref } from 'vue'

const DECLINED_MS = 4000

let declinedTimer: ReturnType<typeof setTimeout> | undefined

/** Why the last thing asked for was not done, for a few seconds: the status bar says it. */
export const declinedWords = ref('')

/** Says why something is not done; true, as a key that was answered. */
export function sayDeclined(words: string): true {
  clearTimeout(declinedTimer)
  declinedWords.value = words
  declinedTimer = setTimeout(() => {
    declinedWords.value = ''
  }, DECLINED_MS)
  return true
}
