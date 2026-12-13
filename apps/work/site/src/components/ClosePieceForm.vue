<script setup lang="ts">
import type { SitePiece } from '../../../src/server/siteFacts'
import WriteBanner from './WriteBanner.vue'
import { computed } from 'vue'
import { connectionLost } from '../stores/siteData'
import { onBeforeUnmount } from 'vue'
import { openFormName } from '../stores/placeState'
import { place } from '../stores/placeState'
import { ref } from 'vue'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { writeUnderWay } from '../stores/writeState'
import { useKeys } from '../composables/useKeys'
import { watch } from 'vue'

/**
 * Closing a piece, in the pane: the owner chooses how it ends (`1` done, `2` given up) and `Ctrl Enter` sends. Nothing
 * is sent by the choice. The write is the console's one way of writing (`writeState`): the form is locked while it is
 * under way, and a refusal stays in it, with who and when when the piece was closed before, until the form closes.
 */
const props = defineProps<{ piece: SitePiece }>()

type Outcome = 'done' | 'given-up'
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

const label = computed(() => {
  return `w-${props.piece.number}`
})

const name = computed(() => {
  return `close/${label.value}`
})

const refusal = computed(() => {
  return refusals[name.value]
})

const isBusy = computed(() => {
  return writeUnderWay.value?.name === name.value
})

const notDone = computed(() => {
  return props.piece.tasks.filter((task) => {
    return task.state !== 'done'
  }).length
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

async function send(): Promise<boolean> {
  if (!outcome.value || writeUnderWay.value || connectionLost.value) {
    return false
  }
  const target = { name: name.value, label: label.value, kind: 'close' } as const
  const body = { work: props.piece.handle, outcome: outcome.value }
  if (await sendWrite(target, { path: '/api/work/close', body })) {
    openFormName.value = ''
  }
  return true
}

function close(): boolean {
  if (isBusy.value) {
    return false
  }
  delete refusals[name.value]
  openFormName.value = ''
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
    return openFormName.value === 'close'
  }
)

/** The form is of this piece: it ends with the place, and when the page is left. */
watch(place, close)
onBeforeUnmount(() => {
  delete refusals[name.value]
  if (openFormName.value === 'close') {
    openFormName.value = ''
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
    <WriteBanner :refusal="refusal" kept="Your choice is kept." @dismiss="delete refusals[name]" />
  </div>
  <div class="pf">
    <button
      class="btn pri"
      type="button"
      :disabled="!outcome || Boolean(writeUnderWay) || Boolean(connectionLost)"
      @click="send">
      {{ isBusy ? 'Closing' : `Close ${label}` }} <span class="kbd">Ctrl Enter</span>
    </button>
    <button class="btn gh" type="button" :disabled="isBusy" @click="close">
      Cancel <span class="kbd">Esc</span>
    </button>
  </div>
</template>
