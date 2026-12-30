<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import KeyCap from './KeyCap.vue'
import { agentInView } from '../stores/workPaneState'
import { copied } from '../stores/rosterState'
import { copyFailed } from '../stores/rosterState'
import { copied as paneCopied } from '../stores/workPaneState'
import { copyFailed as paneCopyFailed } from '../stores/workPaneState'
import { declinedWords } from '../stores/workPaneState'
import { holdTarget } from '../stores/holdState'
import { startTarget } from '../stores/holdState'
import { isInPane } from '../stores/workPaneState'
import { shownRow } from '../stores/workPaneState'
import { workInView } from '../stores/workPaneState'
</script>

<template>
  <span v-if="declinedWords" class="c-err">{{ declinedWords }}</span>
  <CopyHint v-if="isInPane" :copied="paneCopied" :failed="paneCopyFailed" />
  <CopyHint v-else :copied="copied" :failed="copyFailed" />
  <span><KeyCap scope="list" action="next" /> <KeyCap scope="list" action="previous" /> move</span>
  <template v-if="workInView">
    <span v-if="!isInPane"><KeyCap scope="list" action="open" /> into its lists</span>
    <span v-else-if="!shownRow"><KeyCap scope="list" action="open" /> show the row</span>
    <span v-else-if="agentInView"><KeyCap scope="list" action="open" /> brief and report</span>
    <span v-if="isInPane"><KeyCap scope="work" action="back" /> back</span>
    <span v-if="workInView.kind === 'work'"
      ><KeyCap scope="work" action="subtasks" /> subtasks <KeyCap scope="work" action="story" /> story</span
    >
    <span v-else><KeyCap scope="work" action="story" /> story</span>
    <span v-if="workInView.kind === 'work'"
      ><KeyCap scope="work" action="spec" /> spec <KeyCap scope="work" action="design" /> design
      <KeyCap scope="work" action="plan" /> plan</span
    >
    <span v-if="!workInView.closed"><KeyCap scope="everywhere" action="record" /> record</span>
    <span v-if="!workInView.closed"><KeyCap scope="work" action="closeWork" /> close</span>
  </template>
  <span v-if="holdTarget"><KeyCap scope="work" action="hold" /> hold</span>
  <span v-else-if="startTarget"><KeyCap scope="work" action="start" /> start</span>
  <span v-if="!isInPane"><KeyCap scope="list" action="filter" /> filter</span>
  <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
</template>
