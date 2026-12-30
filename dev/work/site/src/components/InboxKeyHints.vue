<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import { DIGITS } from '../utils/keyTable'
import KeyCap from './KeyCap.vue'
import { answerableOf } from '../utils/answerable'
import { computed } from 'vue'
import { copied } from '../stores/inboxState'
import { copyFailed } from '../stores/inboxState'
import { chipCounts } from '../stores/inboxState'
import { selectedRow } from '../stores/inboxState'
import { settling } from '../stores/inboxState'

// The kind of what is selected, as far as its keys go: a question and a
// proposal are answered, the rest settled.
const kind = computed(() => {
  return selectedRow.value?.thing.kind
})

// An agent of a work or a task, which a key opens.
const isOfWork = computed(() => {
  const thing = selectedRow.value?.thing
  return thing?.kind === 'agent' && thing.work !== ''
})

// The selected question or proposal, as the pane answers it.
const answerable = computed(() => {
  return selectedRow.value ? answerableOf(selectedRow.value) : undefined
})

// How many options the digit keys choose: `1` to the last.
const optionCount = computed(() => {
  return Math.min(answerable.value?.options.length ?? 0, DIGITS.length)
})

// A thing left open or a doubt, with the choice made and not yet confirmed.
const isConfirming = computed(() => {
  return Boolean(selectedRow.value && settling[selectedRow.value.name])
})
</script>

<template>
  <CopyHint :copied="copied" :failed="copyFailed" />
  <span><KeyCap scope="list" action="next" /> <KeyCap scope="list" action="previous" /> move</span>
  <span v-if="isOfWork"><KeyCap scope="list" action="openWork" /> its work or task</span>
  <template v-if="answerable">
    <span v-if="optionCount === 1"
      ><span class="kbd">{{ DIGITS[0] }}</span> choose</span
    >
    <span v-else-if="optionCount > 1"
      ><span class="kbd">{{ DIGITS[0] }}</span> <span class="kbd">{{ DIGITS[optionCount - 1] }}</span> choose</span
    >
    <span><KeyCap scope="answering" action="answer" /> answer</span>
    <span><KeyCap scope="answering" action="later" /> later</span>
  </template>
  <template v-else-if="isConfirming">
    <span><KeyCap scope="selectedThing" action="done" /> confirm</span>
    <span><KeyCap scope="answering" action="unchoose" /> take it back</span>
  </template>
  <template v-else-if="kind === 'leftOpen'">
    <span><KeyCap scope="selectedThing" action="leftOpenDone" /> done</span>
    <span><KeyCap scope="selectedThing" action="leftOpenDropped" /> drop</span>
    <span><KeyCap scope="selectedThing" action="leftOpenWork" /> as work</span>
  </template>
  <span v-else-if="kind === 'doubt'"><KeyCap scope="selectedThing" action="stillHolds" /> still holds</span>
  <span v-else-if="kind === 'breach'"><KeyCap scope="selectedThing" action="done" /> done</span>
  <span v-if="chipCounts.get('needs')"><KeyCap scope="list" action="nextNeed" /> next that needs you</span>
  <span v-else><KeyCap scope="everywhere" action="goActivity" /> today's activity</span>
  <span><KeyCap scope="list" action="filter" /> filter</span>
  <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
</template>
