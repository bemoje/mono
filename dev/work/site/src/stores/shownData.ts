import { addressName } from './placeState'
import { computed } from 'vue'
import { front } from './frontData'
import { lawBook } from './lawData'
import { place } from './placeState'
import type { Place } from './placeState'
import { questionRowName } from '../utils/questionNames'
import { refreshFront } from './frontData'
import { refreshLaws } from './lawData'
import { refreshReports } from './reportData'
import { refreshShell } from './shellData'
import { refreshWork } from './workData'
import { shell } from './shellData'
import { watch } from 'vue'
import { workInView } from './workData'

const REFRESH_OF_PLACE: Readonly<Record<Place, () => void>> = {
  front: refreshFront,
  work: refreshWork,
  laws: refreshLaws,
  reports: () => {
    void refreshReports()
  },
}

/** When what is shown was made; none before the first answer. */
export const shownMadeAt = computed(() => {
  const ofPage = { front: front.value, work: workInView.value, laws: lawBook.value, reports: undefined }
  return ofPage[place.value]?.madeAt ?? shell.value?.madeAt
})

/**
 * The names of what is open on the page in view, as a write names them: a question by its number, something left
 * open, a doubt or a breach by its id. None before its data is here.
 */
export const openNamesInView = computed((): ReadonlySet<string> | undefined => {
  if (place.value === 'front' && front.value) {
    const { questions, laws, leftOpen } = front.value
    return new Set([
      ...questions.map((question) => {
        return question.name
      }),
      ...laws.map((matter) => {
        return matter.kind === 'proposal' ? matter.name : matter.id
      }),
      ...leftOpen.map((left) => {
        return left.id
      }),
    ])
  }
  return place.value === 'work' ? openNamesOfWork() : openNamesOfLaws()
})

function openNamesOfWork(): ReadonlySet<string> | undefined {
  const work = workInView.value
  return (
    work &&
    new Set([
      ...work.questions.flatMap((question) => {
        return question.settled ? [] : [question.name]
      }),
      ...work.leftOpen.flatMap((left) => {
        return left.settled ? [] : [left.id]
      }),
    ])
  )
}

function openNamesOfLaws(): ReadonlySet<string> | undefined {
  const book = place.value === 'laws' ? lawBook.value : undefined
  return (
    book &&
    new Set([
      ...book.laws.flatMap((law) => {
        return law.open.map((event) => {
          return event.id
        })
      }),
      ...book.proposals.map(questionRowName),
    ])
  )
}

/** Asks the server again for what is shown: for the shell only while the tab is hidden. */
export function refreshShown(): void {
  refreshShell()
  if (document.visibilityState !== 'hidden') {
    REFRESH_OF_PLACE[place.value]()
  }
}

/**
 * Asks for the page as the owner goes to it, and as a hidden tab is shown again, until the returned function is
 * called.
 */
export function followShownPage(): () => void {
  // The laws and reports keep their rows as the owner moves among them
  const stopWatching = watch(
    () => {
      return place.value === 'work' ? addressName.value : place.value
    },
    () => {
      REFRESH_OF_PLACE[place.value]()
    },
    { immediate: true }
  )
  const onVisibility = (): void => {
    if (document.visibilityState === 'visible') {
      REFRESH_OF_PLACE[place.value]()
    }
  }
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    stopWatching()
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
