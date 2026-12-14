<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { countOf } from '../utils/countOf'
import type { SitePiece } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { computed } from 'vue'
import { goTo } from '../stores/placeState'
import { nowMs } from '../stores/siteData'
import { openCloseForm } from '../stores/piecePageState'
import { pieceNameOf } from '../utils/pieceNames'
import { stageWords } from '../utils/pieceLook'
import { taskProgress } from '../utils/pieceLook'
import { siteFacts } from '../stores/siteData'
import { useKeys } from '../composables/useKeys'

/** A piece, read: where its tasks are, its commits, its agents, its decisions. Its page is `Enter`. */
const props = defineProps<{ piece: SitePiece }>()

const progress = computed(() => {
  return taskProgress(props.piece)
})

const isAllDone = computed(() => {
  return progress.value !== undefined && progress.value.done === progress.value.all
})

const decisions = computed(() => {
  return (siteFacts.value?.events ?? []).filter((event) => {
    return event.type === 'decision' && event.work === props.piece.handle
  })
})

const lastDecision = computed(() => {
  const last = decisions.value.at(-1)
  return last?.type === 'decision' ? last.what : ''
})

const agentsWords = computed(() => {
  const working = props.piece.agents.filter((agent) => {
    return !agent.reported
  }).length
  const all = props.piece.agents.length
  if (all === 0) {
    return 'none'
  }
  return working === 0 ? `${all}, all reported` : `${all}, ${working} not reported`
})

function openPage(): void {
  goTo(pieceNameOf(props.piece))
}

/** Its page opens with the question of how it ends in the pane: nothing is sent from here. */
function openPageWithCloseForm(): boolean {
  if (props.piece.closed) {
    return false
  }
  goTo(pieceNameOf(props.piece))
  return openCloseForm()
}

useKeys('piece', { closePiece: openPageWithCloseForm })
</script>

<template>
  <div class="ph">
    <span class="ref">{{ pieceNameOf(piece) }}</span>
    <span class="h2">{{ piece.title }}</span>
    <span v-if="progress" :class="['pill push', isAllDone ? 'p-done' : 'p-idle']"
      ><span class="dot"></span>{{ progress.done }} of {{ progress.all }}</span
    >
  </div>
  <div class="pb">
    <p v-if="isAllDone">Every task is done. Claude closes the piece when you have looked at it.</p>
    <p v-else-if="progress">
      {{ progress.done }} of {{ countOf(progress.all, 'task') }} {{ progress.all === 1 ? 'is' : 'are' }} done.
    </p>
    <p v-else>No plan yet.</p>
    <p v-for="item in piece.forClaude" :key="item" class="ink2">For Claude: {{ item }}</p>
    <dl class="dl">
      <template v-if="stageWords(piece)">
        <dt>Stage</dt>
        <dd>{{ stageWords(piece) }}</dd>
      </template>
      <template v-if="piece.commits.length">
        <dt>Commits</dt>
        <dd>{{ piece.commits.length }}, the last {{ ago(nowMs, piece.commits[0]?.at ?? '') }}</dd>
      </template>
      <dt>Agents</dt>
      <dd>{{ agentsWords }}</dd>
      <template v-if="decisions.length">
        <dt>Decisions</dt>
        <dd>{{ decisions.length }}, the last: {{ lastDecision }}</dd>
      </template>
    </dl>
    <div class="row">
      <button class="btn" type="button" @click="openPage">Its story <KeyCap scope="list" action="open" /></button>
      <button v-if="!piece.closed" class="btn gh" type="button" @click="openPageWithCloseForm">
        Close it now <KeyCap scope="piece" action="closePiece" />
      </button>
    </div>
  </div>
</template>
