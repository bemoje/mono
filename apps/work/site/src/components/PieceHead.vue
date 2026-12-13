<script setup lang="ts">
/** The head of a piece's page: its name, title, state and tasks done of all, and what the owner does with it. */
import KeyCap from './KeyCap.vue'
import { openCloseForm } from '../stores/piecePageState'
import { computed } from 'vue'
import { nowMs } from '../stores/siteData'
import { openRecordForm } from '../stores/recordState'
import { pieceInView } from '../stores/piecePageState'
import { pieceLook } from '../utils/pieceLook'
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
  </div>
</template>
