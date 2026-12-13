<script setup lang="ts">
import type { Receipt } from '../stores/writeState'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import { ago } from '../utils/ages'
import { clock } from '../utils/ages'
import { computed } from 'vue'
import { now } from '../stores/workData'
import { shortOf } from '../utils/inboxRows'
import { site } from '../stores/workData'
import { whoWords } from '../utils/inboxRows'

/**
 * A question to the owner, read: its words, its options, what it holds up. The slot `answer` is where the options
 * are answered; by default they are only shown.
 */
const props = defineProps<{ question: SiteQuestion; receipt?: Receipt }>()

const asked = computed(() => {
  return props.question.asked
})

const piece = computed(() => {
  return site.value?.pieces.find((one) => {
    return one.handle === asked.value.work
  })
})

const kind = computed(() => {
  const { holdsUp, kind: said, work } = asked.value
  if (!holdsUp) {
    return said === 'action' ? 'you do' : 'decide'
  }
  const task = props.question.holdsUpTask === undefined ? '' : `, task ${props.question.holdsUpTask}`
  return `${['holds up', shortOf(work)].filter(Boolean).join(' ')}${task}`
})

const holdsUpTask = computed(() => {
  const n = props.question.holdsUpTask
  const task = piece.value?.tasks.find((one) => {
    return one.n === n
  })
  return task ? `Task ${task.n}: ${task.title}` : asked.value.holdsUp
})

function isPick(index: number): boolean {
  const { pick, says, options } = asked.value
  const named = pick?.trim().toLowerCase()
  return (
    named !== undefined &&
    [says?.[index], options[index]].some((one) => {
      return one?.trim().toLowerCase() === named
    })
  )
}
</script>

<template>
  <div class="ph">
    <span class="ref">Q{{ asked.q }}</span>
    <span v-if="receipt" class="pill p-done"><span class="dot"></span>{{ receipt.pill }}</span>
    <span v-else class="pill p-attn"><span class="dot"></span>{{ kind }}</span>
    <span class="meta push">asked {{ ago(now, asked.at) }}</span>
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
          <span v-if="isPick(index)" class="pill p-idle">Claude's pick</span>
          <span v-else></span>
        </div>
      </div>
    </slot>
    <hr class="sep" />
    <dl class="dl">
      <template v-if="piece">
        <dt>Piece</dt>
        <dd>
          <span class="ref">{{ shortOf(piece.handle) }}</span> {{ piece.title }}
        </dd>
      </template>
      <template v-if="asked.holdsUp">
        <dt>Holds up</dt>
        <dd>{{ holdsUpTask }}</dd>
      </template>
      <dt>Asked</dt>
      <dd>{{ clock(asked.at) }} by {{ whoWords(asked.by) }}</dd>
      <dt>Id</dt>
      <dd class="mono">
        {{ asked.id }} <span class="meta">y copies Q{{ asked.q }}</span>
      </dd>
    </dl>
  </div>
</template>
