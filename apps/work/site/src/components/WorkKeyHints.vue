<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import KeyCap from './KeyCap.vue'
import { copied } from '../stores/workPageState'
import { copyFailed } from '../stores/workPageState'
import { workInView } from '../stores/workPageState'
import { selectedAgent } from '../stores/workPageState'
</script>

<template>
  <template v-if="workInView">
    <CopyHint :copied="copied" :failed="copyFailed" />
    <span><KeyCap scope="list" action="next" /> <KeyCap scope="list" action="previous" /> move</span>
    <span v-if="workInView.kind === 'work'"
      ><KeyCap scope="work" action="subtasks" /> subtasks <KeyCap scope="work" action="story" /> story</span
    >
    <span v-else><KeyCap scope="work" action="story" /> story</span>
    <span v-if="workInView.kind === 'work'"
      ><KeyCap scope="work" action="spec" /> spec <KeyCap scope="work" action="design" /> design
      <KeyCap scope="work" action="plan" /> plan</span
    >
    <span v-if="selectedAgent"><KeyCap scope="list" action="open" /> brief and report</span>
    <span v-if="!workInView.closed"><KeyCap scope="everywhere" action="record" /> record</span>
    <span v-if="!workInView.closed"><KeyCap scope="work" action="closeWork" /> close</span>
    <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
  </template>
</template>
