<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import KeyCap from './KeyCap.vue'
import { copied } from '../stores/reportState'
import { copyFailed } from '../stores/reportState'
import { selectedReport } from '../stores/reportState'
</script>

<template>
  <CopyHint :copied="copied" :failed="copyFailed" />
  <span><KeyCap scope="list" action="next" /> <KeyCap scope="list" action="previous" /> move</span>
  <span v-if="selectedReport?.kind === 'asked'"><KeyCap scope="report" action="askInput" /> input</span>
  <span v-else><KeyCap scope="report" action="makeReport" /> make again</span>
  <span><KeyCap scope="list" action="filter" /> filter the rows</span>
  <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
</template>
