<script setup lang="ts">
import { DIGITS } from '../utils/keyTable'
import { answerableOf } from '../utils/answerable'
import { computed } from 'vue'
import { copied } from '../stores/inboxState'
import { copyFailed } from '../stores/inboxState'
import { chipCounts } from '../stores/inboxState'
import { selectedRow } from '../stores/inboxState'
import { settling } from '../stores/inboxState'

/** The kind of what is selected, as far as its keys go: a question and a proposal are answered, the rest settled. */
const kind = computed(() => {
  return selectedRow.value?.thing.kind
})

/** The selected question or proposal, as the pane answers it. */
const answerable = computed(() => {
  return selectedRow.value ? answerableOf(selectedRow.value) : undefined
})

/** How many options the digit keys choose: `1` to the last. */
const optionCount = computed(() => {
  return Math.min(answerable.value?.options.length ?? 0, DIGITS.length)
})

/** A put-off thing or a doubt, with the choice made and not yet confirmed. */
const isConfirming = computed(() => {
  return Boolean(selectedRow.value && settling[selectedRow.value.name])
})
</script>

<template>
  <span v-if="copyFailed" class="c-err">Not copied: the browser refused</span>
  <span v-else-if="copied">Copied {{ copied }}</span>
  <span><span class="kbd">j</span> <span class="kbd">k</span> move</span>
  <span v-if="kind === 'piece'"><span class="kbd">Enter</span> its story</span>
  <template v-if="answerable">
    <span v-if="optionCount === 1"><span class="kbd">1</span> choose</span>
    <span v-else-if="optionCount > 1"
      ><span class="kbd">1</span> <span class="kbd">{{ DIGITS[optionCount - 1] }}</span> choose</span
    >
    <span><span class="kbd">Ctrl Enter</span> answer</span>
    <span><span class="kbd">l</span> later</span>
  </template>
  <template v-else-if="isConfirming">
    <span><span class="kbd">Ctrl Enter</span> confirm</span>
    <span><span class="kbd">Esc</span> take it back</span>
  </template>
  <template v-else-if="kind === 'putOff'">
    <span><span class="kbd">Shift D</span> done</span>
    <span><span class="kbd">Shift X</span> drop</span>
  </template>
  <span v-else-if="kind === 'doubt'"><span class="kbd">h</span> still holds</span>
  <span v-else-if="kind === 'breach'"><span class="kbd">Ctrl Enter</span> done</span>
  <span v-if="chipCounts.get('needs')"><span class="kbd">u</span> next that needs you</span>
  <span v-else><span class="kbd">g</span> <span class="kbd">a</span> today's activity</span>
  <span><span class="kbd">/</span> filter</span>
  <span><span class="kbd">?</span> all keys</span>
</template>
