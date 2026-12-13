<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import KeyCap from './KeyCap.vue'
import { computed } from 'vue'
import { copied } from '../stores/lawState'
import { copyFailed } from '../stores/lawState'
import { doubtsOf } from '../utils/lawRows'
import { isLawStanding } from '../utils/lawRows'
import { selectedRow } from '../stores/lawState'
import { paneForm } from '../stores/lawFormState'

/** What the status bar says of Laws: the keys of a form while one is in the pane, else of the selected law. */
const isSelectedLawStanding = computed(() => {
  return isLawStanding(selectedRow.value?.law)
})

const isSelectedLawInDoubt = computed(() => {
  return doubtsOf(selectedRow.value?.law).length > 0
})
</script>

<template>
  <CopyHint :copied="copied" :failed="copyFailed" />
  <template v-if="paneForm">
    <span><KeyCap scope="form" action="send" /> send</span>
    <span><KeyCap scope="form" action="close" /> close, the draft stays</span>
  </template>
  <template v-else>
    <span><KeyCap scope="list" action="next" /> <KeyCap scope="list" action="previous" /> move</span>
    <span><KeyCap scope="selectedThing" action="makeLaw" /> make</span>
    <template v-if="isSelectedLawStanding">
      <span v-if="isSelectedLawInDoubt"><KeyCap scope="selectedThing" action="stillHolds" /> still holds</span>
      <span><KeyCap scope="selectedThing" action="change" /> change</span>
      <span><KeyCap scope="selectedThing" action="repeal" /> repeal</span>
    </template>
  </template>
  <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
</template>
