<script setup lang="ts">
import type { SiteQuestion } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { keyLabelOf } from '../utils/keyLabels'
import { nowMs } from '../stores/siteData'
import { workOrTaskNameOf } from '../utils/workNames'
import { workOrTaskOfHandle } from '../utils/workNames'
import { questionLabel } from '../utils/questionNames'
import { shortWorkOrTaskName } from '../utils/workNames'
import { siteFacts } from '../stores/siteData'
import { whoWords } from '../utils/settlements'

/** A question to the owner, read: its words, what it holds up. The slot `answer` is where it is answered. */
const props = defineProps<{ question: SiteQuestion }>()

const COPY_KEY = keyLabelOf('list', 'copy')

const asked = computed(() => {
  return props.question.asked
})

const label = computed(() => {
  return questionLabel(asked.value)
})

const work = computed(() => {
  return siteFacts.value ? workOrTaskOfHandle(siteFacts.value, asked.value.work ?? asked.value.task) : undefined
})

const kindWords = computed(() => {
  const { holdsUp, kind } = asked.value
  const handle = asked.value.work ?? asked.value.task
  if (!holdsUp) {
    return kind === 'action' ? 'you do' : 'decide'
  }
  const subtask = props.question.holdsUpSubtask === undefined ? '' : `, subtask ${props.question.holdsUpSubtask}`
  return `${['holds up', shortWorkOrTaskName(handle)].filter(Boolean).join(' ')}${subtask}`
})

const holdsUpWords = computed(() => {
  const n = props.question.holdsUpSubtask
  const subtask = (work.value?.kind === 'work' ? work.value.subtasks : []).find((one) => {
    return one.n === n
  })
  return subtask ? `Subtask ${subtask.n}: ${subtask.title}` : asked.value.holdsUp
})
</script>

<template>
  <div class="ph">
    <span class="ref">{{ label }}</span>
    <span class="pill p-attn"><span class="dot"></span>{{ kindWords }}</span>
    <span class="meta push">asked {{ ago(nowMs, asked.at) }}</span>
  </div>
  <div class="pb">
    <p class="q">{{ asked.question }}</p>
    <p v-if="asked.why" class="ink2">{{ asked.why }}</p>
    <slot name="answer"></slot>
    <hr class="sep" />
    <dl class="dl">
      <template v-if="work">
        <dt>{{ work.kind === 'work' ? 'Work' : 'Task' }}</dt>
        <dd>
          <span class="ref">{{ workOrTaskNameOf(work) }}</span> {{ work.title }}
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
