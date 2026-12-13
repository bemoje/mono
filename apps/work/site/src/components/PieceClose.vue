<script setup lang="ts">
import { ApiError } from '../api/workApi'
import type { SitePiece } from '../../../src/server/siteFacts'
import { clock } from '../utils/ages'
import { computed } from 'vue'
import { lost } from '../stores/workData'
import { markRestarted } from '../stores/workData'
import { onBeforeUnmount } from 'vue'
import { openForm } from '../stores/placeState'
import { place } from '../stores/placeState'
import { post } from '../api/workApi'
import { ref } from 'vue'
import { refresh } from '../stores/workData'
import { useKeys } from '../composables/useKeys'
import { watch } from 'vue'
import { whoWords } from '../utils/inboxRows'

/**
 * Closing a piece, in the pane: the owner chooses how it ends (`1` done, `2` given up) and `Ctrl Enter` sends. Nothing
 * is sent by the choice. While the write is under way the form is locked; a refusal stays in it, with who and when
 * when the piece was closed before.
 */
const props = defineProps<{ piece: SitePiece }>()

type Outcome = 'done' | 'given-up'
const GIVE_UP_MS = 10_000
const OUTCOMES: readonly {
  readonly id: Outcome
  readonly key: string
  readonly title: string
  readonly says: string
}[] = [
  { id: 'done', key: '1', title: 'Done', says: 'The work is finished.' },
  { id: 'given-up', key: '2', title: 'Given up', says: 'It stops here, and nothing more is done on it.' },
]

const outcome = ref<Outcome>()
const isBusy = ref(false)
const refusal = ref('')

const notDone = computed(() => {
  return props.piece.tasks.filter((task) => {
    return task.state !== 'done'
  }).length
})

const label = computed(() => {
  return `w-${props.piece.number}`
})

function choose(chord: string): boolean {
  const chosen = OUTCOMES.find((one) => {
    return one.key === chord
  })
  if (!chosen || isBusy.value) {
    return false
  }
  outcome.value = chosen.id
  return true
}

function refusalWords(thrown: unknown, isGivenUp: boolean): string {
  if (isGivenUp) {
    return 'The server did not answer in 10 s. It may not have heard: look at the story before sending again.'
  }
  if (!(thrown instanceof ApiError)) {
    return 'The server does not answer.'
  }
  const { settled } = thrown
  return settled
    ? `${thrown.message}. It was settled at ${clock(settled.at)} by ${whoWords(settled.by)}.`
    : thrown.message
}

async function send(): Promise<boolean> {
  if (!outcome.value || isBusy.value || lost.value) {
    return false
  }
  isBusy.value = true
  refusal.value = ''
  const stopper = new AbortController()
  const timer = setTimeout(() => {
    stopper.abort()
  }, GIVE_UP_MS)
  try {
    await post('/api/work/close', { work: props.piece.handle, outcome: outcome.value }, stopper.signal)
    openForm.value = ''
    refresh()
  } catch (thrown) {
    refusal.value = refusalWords(thrown, stopper.signal.aborted)
    if (thrown instanceof ApiError && thrown.isRestarted) {
      markRestarted()
    } else {
      refresh()
    }
  } finally {
    clearTimeout(timer)
    isBusy.value = false
  }
  return true
}

function close(): boolean {
  if (isBusy.value) {
    return false
  }
  openForm.value = ''
  return true
}

useKeys(
  'form',
  {
    pick: choose,
    send,
    close,
  },
  () => {
    return openForm.value === 'close'
  }
)

/** The form is of this piece: it ends with the place, and when the page is left. */
watch(place, close)
onBeforeUnmount(() => {
  if (openForm.value === 'close') {
    openForm.value = ''
  }
})
</script>

<template>
  <div class="ph">
    <b>Close</b><span class="ref">{{ label }}</span
    ><span class="kbd push">Esc</span>
  </div>
  <div class="pb">
    <p class="q">How does {{ piece.title }} end?</p>
    <div class="col opts" role="radiogroup" aria-label="How it ends">
      <button
        v-for="one in OUTCOMES"
        :key="one.id"
        :class="['opt', { sel: outcome === one.id }]"
        type="button"
        role="radio"
        :aria-checked="outcome === one.id"
        :disabled="isBusy"
        @click="outcome = one.id">
        <span class="kbd">{{ one.key }}</span>
        <span
          ><b>{{ one.title }}</b> <span class="ink2">{{ one.says }}</span></span
        >
      </button>
    </div>
    <p v-if="outcome === 'done' && notDone" class="meta">
      {{ notDone }} of {{ piece.tasks.length }} tasks are not done.
    </p>
    <p v-if="!outcome" class="meta">Choose one: nothing is sent until you press Ctrl Enter.</p>
    <div v-if="refusal" class="banner p-err" role="alert">
      <span class="grow"><b>Not closed.</b> {{ refusal }}</span>
    </div>
  </div>
  <div class="pf">
    <button class="btn pri" type="button" :disabled="!outcome || isBusy || Boolean(lost)" @click="send">
      {{ isBusy ? 'Closing' : `Close ${label}` }} <span class="kbd">Ctrl Enter</span>
    </button>
    <button class="btn gh" type="button" :disabled="isBusy" @click="close">
      Cancel <span class="kbd">Esc</span>
    </button>
  </div>
</template>
