<script setup lang="ts">
/** The head of a piece's page: its name, title, state, tasks done, stage, what it owes next, and what the owner does with it. */
import KeyCap from './KeyCap.vue'
import { openCloseForm } from '../stores/piecePageState'
import { computed } from 'vue'
import { nowMs } from '../stores/siteData'
import { openRecordForm } from '../stores/recordState'
import { pieceInView } from '../stores/piecePageState'
import { NO_DEFINITION_WORDS } from '../utils/pieceLook'
import { pieceLook } from '../utils/pieceLook'
import { reviewWords } from '../utils/pieceLook'
import { stageWords } from '../utils/pieceLook'
import { pieceNameOf } from '../utils/pieceNames'
import { pieceAgentState } from '../utils/pieceLook'
import { taskProgress } from '../utils/pieceLook'
import { progressWidth } from '../utils/pieceLook'
import { showPaper } from '../stores/piecePageState'
import { siteFacts } from '../stores/siteData'

const progress = computed(() => {
  return pieceInView.value ? taskProgress(pieceInView.value) : undefined
})

const pieceLookNow = computed(() => {
  return pieceInView.value && siteFacts.value
    ? pieceLook(
        pieceInView.value,
        pieceAgentState(pieceInView.value, siteFacts.value, nowMs.value),
        progress.value
      )
    : undefined
})

const stage = computed(() => {
  const piece = pieceInView.value
  if (!piece || piece.closed) {
    return undefined
  }
  return {
    words: stageWords(piece),
    owed: piece.owed,
    reviews: reviewWords(piece),
    isDefined: piece.definition !== undefined,
  }
})
</script>

<template>
  <div v-if="pieceInView && pieceLookNow" class="phead">
    <span class="ref">{{ pieceNameOf(pieceInView) }}</span>
    <h1 class="h1">{{ pieceInView.title }}</h1>
    <span :class="['pill', `p-${pieceLookNow.tone}`]"
      ><span :class="pieceLookNow.mark"></span>{{ pieceLookNow.pill }}</span
    >
    <span v-if="progress" class="row">
      <span class="bar"><i :style="{ width: progressWidth(progress) }"></i></span>
      <span class="meta mono">{{ progress.done }} of {{ progress.all }}</span>
    </span>
    <span v-else class="meta">no plan yet</span>
    <span class="grow"></span>
    <button class="btn gh" type="button" :disabled="!pieceInView.design" @click="showPaper(pieceInView.design)">
      Design <KeyCap scope="piece" action="design" />
    </button>
    <button class="btn gh" type="button" :disabled="!pieceInView.plan" @click="showPaper(pieceInView.plan)">
      Plan <KeyCap scope="piece" action="plan" />
    </button>
    <template v-if="!pieceInView.closed">
      <button class="btn" type="button" @click="openRecordForm">
        Record <KeyCap scope="everywhere" action="record" />
      </button>
      <button class="btn gh" type="button" @click="openCloseForm">
        Close <KeyCap scope="piece" action="closePiece" />
      </button>
    </template>
    <div v-if="stage" class="pstage">
      <p>
        <b>Stage</b> {{ stage.words }}<span v-if="stage.reviews" class="meta">, reviews: {{ stage.reviews }}</span>
      </p>
      <p class="ink2">Owes next: {{ stage.owed }}</p>
      <p v-if="!stage.isDefined" class="ink2">{{ NO_DEFINITION_WORDS }}</p>
    </div>
  </div>
</template>
