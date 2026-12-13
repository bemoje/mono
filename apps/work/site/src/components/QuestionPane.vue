<script setup lang="ts">
import type { Receipt } from '../stores/writeState'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { isPickedOption } from '../utils/answerable'
import { nowMs } from '../stores/siteData'
import { shortPieceName } from '../utils/pieceNames'
import { siteFacts } from '../stores/siteData'
import { whoWords } from '../utils/settlements'

/**
 * A question to the owner, read: its words, its options, what it holds up. The slot `answer` is where the options
 * are answered; by default they are only shown.
 */
const props = defineProps<{ question: SiteQuestion; receipt?: Receipt }>()

const asked = computed(() => {
  return props.question.asked
})

const piece = computed(() => {
  return siteFacts.value?.pieces.find((one) => {
    return one.handle === asked.value.work
  })
})

const kind = computed(() => {
  const { holdsUp, kind: said, work } = asked.value
  if (!holdsUp) {
    return said === 'action' ? 'you do' : 'decide'
  }
  const task = props.question.holdsUpTask === undefined ? '' : `, task ${props.question.holdsUpTask}`
  return `${['holds up', shortPieceName(work)].filter(Boolean).join(' ')}${task}`
})

const holdsUpTask = computed(() => {
  const n = props.question.holdsUpTask
  const task = piece.value?.tasks.find((one) => {
    return one.n === n
  })
  return task ? `Task ${task.n}: ${task.title}` : asked.value.holdsUp
})
</script>

<template>
  <div class="ph">
    <span class="ref">Q{{ asked.q }}</span>
    <span v-if="receipt" class="pill p-done"><span class="dot"></span>{{ receipt.pill }}</span>
    <span v-else class="pill p-attn"><span class="dot"></span>{{ kind }}</span>
    <span class="meta push">asked {{ ago(nowMs, asked.at) }}</span>
  </div>
  <div class="pb">
    <p :class="['q', { done: receipt }]">{{ asked.question }}</p>
    <p v-if="asked.why" class="ink2">{{ asked.why }}</p>
    <slot name="answer">
      <div v-if="asked.how" class="code">{{ asked.how }}</div>
      <div class="col opts">
        <div v-for="(option, index) in asked.options" :key="index" class="opt">
          <span class="kbd">{{ index + 1 }}</span>
          <span
            ><span v-if="asked.says?.[index]" class="say">{{ asked.says[index] }}</span
            >{{ option }}</span
          >
          <span v-if="isPickedOption(asked, index, asked.says)" class="pill p-idle">Claude's pick</span>
          <span v-else></span>
        </div>
      </div>
    </slot>
    <hr class="sep" />
    <dl class="dl">
      <template v-if="piece">
        <dt>Piece</dt>
        <dd>
          <span class="ref">{{ shortPieceName(piece.handle) }}</span> {{ piece.title }}
        </dd>
      </template>
      <template v-if="asked.holdsUp">
        <dt>Holds up</dt>
        <dd>{{ holdsUpTask }}</dd>
      </template>
      <dt>Asked</dt>
      <dd>{{ clockTime(asked.at) }} by {{ whoWords(asked.by) }}</dd>
      <dt>Id</dt>
      <dd class="mono">
        {{ asked.id }} <span class="meta">y copies Q{{ asked.q }}</span>
      </dd>
    </dl>
  </div>
</template>
