<script setup lang="ts">
import { computed } from 'vue'
import { copied } from '../stores/lawState'
import { copyFailed } from '../stores/lawState'
import { selectedRow } from '../stores/lawState'
import { paneForm } from '../stores/lawFormState'

/** What the status bar says of Laws: the keys of a form while one is in the pane, else of the selected law. */
const isStanding = computed(() => {
  return Boolean(selectedRow.value?.law && !selectedRow.value.law.repealed)
})

const hasDoubt = computed(() => {
  return Boolean(
    selectedRow.value?.law?.open.some((event) => {
      return event.type === 'law-doubted'
    })
  )
})
</script>

<template>
  <span v-if="copyFailed" class="c-err">Not copied: the browser refused</span>
  <span v-else-if="copied">Copied {{ copied }}</span>
  <template v-if="paneForm">
    <span><span class="kbd">Ctrl Enter</span> send</span>
    <span><span class="kbd">Esc</span> close, the draft stays</span>
  </template>
  <template v-else>
    <span><span class="kbd">j</span> <span class="kbd">k</span> move</span>
    <span><span class="kbd">m</span> make</span>
    <template v-if="isStanding">
      <span v-if="hasDoubt"><span class="kbd">h</span> still holds</span>
      <span><span class="kbd">c</span> change</span>
      <span><span class="kbd">Shift R</span> repeal</span>
    </template>
  </template>
  <span><span class="kbd">?</span> all keys</span>
</template>
