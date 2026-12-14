<script setup lang="ts">
import type { Receipt } from '../stores/writeState'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { keyLabelOf } from '../utils/keyLabels'
import { nowMs } from '../stores/siteData'
import { pieceNameOf } from '../utils/pieceNames'
import { pieceOfHandle } from '../utils/pieceNames'
import { questionLabel } from '../utils/questionNames'
import { shortPieceName } from '../utils/pieceNames'
import { siteFacts } from '../stores/siteData'
import { whoWords } from '../utils/settlements'

/** A question to the owner, read: its words, what it holds up. The slot `answer` is where it is answered. */
const props = defineProps<{ question: SiteQuestion; receipt?: Receipt }>()

const COPY_KEY = keyLabelOf('list', 'copy')

const asked = computed(() => {
  return props.question.asked
})

const label = computed(() => {
  return questionLabel(asked.value)
})

const piece = computed(() => {
  return siteFacts.value ? pieceOfHandle(siteFacts.value, asked.value.work) : undefined
})

const kindWords = computed(() => {
  const { holdsUp, kind, work } = asked.value
  if (!holdsUp) {
    return kind === 'action' ? 'you do' : 'decide'
  }
  const task = props.question.holdsUpTask === undefined ? '' : `, task ${props.question.holdsUpTask}`
  return `${['holds up', shortPieceName(work)].filter(Boolean).join(' ')}${task}`
})

const holdsUpWords = computed(() => {
  const n = props.question.holdsUpTask
  const task = piece.value?.tasks.find((one) => {
    return one.n === n
  })
  return task ? `Task ${task.n}: ${task.title}` : asked.value.holdsUp
})
</script>

<template>
  <div class="ph">
    <span class="ref">{{ label }}</span>
    <span v-if="receipt" class="pill p-done"><span class="dot"></span>{{ receipt.pill }}</span>
    <span v-else class="pill p-attn"><span class="dot"></span>{{ kindWords }}</span>
    <span class="meta push">asked {{ ago(nowMs, asked.at) }}</span>
  </div>
  <div class="pb">
    <p :class="['q', { done: receipt }]">{{ asked.question }}</p>
    <p v-if="asked.why" class="ink2">{{ asked.why }}</p>
    <slot name="answer"></slot>
    <hr class="sep" />
    <dl class="dl">
      <template v-if="piece">
        <dt>Piece</dt>
        <dd>
          <span class="ref">{{ pieceNameOf(piece) }}</span> {{ piece.title }}
        </dd>
      </template>
      <template v-if="asked.holdsUp">
        <dt>Holds up</dt>
        <dd>{{ holdsUpWords }}</dd>
      </template>
      <template v-if="asked.pick">
        <dt>Claude's pick</dt>
        <dd>{{ asked.pick }}</dd>
      </template>
      <dt>Asked</dt>
      <dd>{{ clockTime(asked.at) }} by {{ whoWords(asked.by) }}</dd>
      <dt>Id</dt>
      <dd class="mono">
        {{ asked.id }} <span class="meta">{{ COPY_KEY }} copies {{ label }}</span>
      </dd>
    </dl>
  </div>
</template>
