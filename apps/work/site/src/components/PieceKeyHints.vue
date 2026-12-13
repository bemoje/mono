<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import KeyCap from './KeyCap.vue'
import { copied } from '../stores/piecePageState'
import { copyFailed } from '../stores/piecePageState'
import { pieceInView } from '../stores/piecePageState'
import { selectedAgent } from '../stores/piecePageState'
</script>

<template>
  <template v-if="pieceInView">
    <CopyHint :copied="copied" :failed="copyFailed" />
    <span><KeyCap scope="list" action="next" /> <KeyCap scope="list" action="previous" /> move</span>
    <span><KeyCap scope="piece" action="tasks" /> tasks <KeyCap scope="piece" action="story" /> story</span>
    <span><KeyCap scope="piece" action="design" /> design <KeyCap scope="piece" action="plan" /> plan</span>
    <span v-if="selectedAgent"><KeyCap scope="list" action="open" /> brief and report</span>
    <span v-if="!pieceInView.closed"><KeyCap scope="everywhere" action="record" /> record</span>
    <span v-if="!pieceInView.closed"><KeyCap scope="piece" action="closePiece" /> close</span>
    <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
  </template>
</template>
