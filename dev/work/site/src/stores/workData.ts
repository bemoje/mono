import { addressName } from './placeState'
import { computed } from 'vue'
import { fetchWork } from '../api/siteApi'
import { keptAnswer } from './shellData'
import { place } from './placeState'

// The answer with the name asked for: an old one is not shown as another's
const asked = keptAnswer(async () => {
  const name = addressName.value
  return { name, answer: await fetchWork(name) }
})

/** Asks the server again for the work or task of the address. */
export const refreshWork = asked.refresh

/** What the server said of the work or task of the address; none before it answered. */
export const workAnswer = computed(() => {
  const { value } = asked.answer
  return place.value === 'work' && value?.name === addressName.value ? value.answer : undefined
})

/** The work or task of the page; none elsewhere, before the answer, and for one that is not found. */
export const workInView = computed(() => {
  return workAnswer.value?.isFound ? workAnswer.value.work : undefined
})
