<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import KeyCap from './KeyCap.vue'
import { copied } from '../stores/activityState'
import { copyFailed } from '../stores/activityState'
import { selectedRow } from '../stores/activityState'
</script>

<template>
  <CopyHint :copied="copied" :failed="copyFailed" />
  <span><KeyCap scope="list" action="next" /> <KeyCap scope="list" action="previous" /> move</span>
  <span v-if="selectedRow?.pieceName"><KeyCap scope="list" action="open" /> its piece</span>
  <span><KeyCap scope="list" action="nextChip" /> next filter</span>
  <span><KeyCap scope="list" action="filter" /> find</span>
  <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
</template>
