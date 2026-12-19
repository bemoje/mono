<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import KeyCap from './KeyCap.vue'
import { copied } from '../stores/rosterState'
import { copyFailed } from '../stores/rosterState'
import { selectedRow } from '../stores/rosterState'
</script>

<template>
  <CopyHint :copied="copied" :failed="copyFailed" />
  <span><KeyCap scope="list" action="next" /> <KeyCap scope="list" action="previous" /> move</span>
  <span v-if="selectedRow"><KeyCap scope="list" action="open" /> its story</span>
  <span v-if="selectedRow && !selectedRow.item.closed"><KeyCap scope="work" action="closeWork" /> close</span>
  <span><KeyCap scope="list" action="filter" /> filter</span>
  <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
</template>
