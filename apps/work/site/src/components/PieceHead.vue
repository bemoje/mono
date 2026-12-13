<script setup lang="ts">
import { openCloseForm } from '../stores/piecePageState'
import { computed } from 'vue'
import { nowMs } from '../stores/siteData'
import { openRecordForm } from '../stores/recordState'
import { pieceInView } from '../stores/piecePageState'
import { pieceLook } from '../utils/pieceLook'
import { pieceAgentState } from '../utils/pieceLook'
import { taskProgress } from '../utils/pieceLook'
import { progressWidth } from '../utils/pieceLook'
import { showPaper } from '../stores/piecePageState'
import { siteFacts } from '../stores/siteData'

/** The head of a piece's page: its handle, title, state and tasks done of all, and what the owner does with it. */
const progress = computed(() => {
  return pieceInView.value ? taskProgress(pieceInView.value) : undefined
})

const look = computed(() => {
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
  <div v-if="pieceInView && look" class="phead">
    <span class="ref">w-{{ pieceInView.number }}</span>
    <h1 class="h1">{{ pieceInView.title }}</h1>
    <span :class="['pill', `p-${look.tone}`]"><span :class="look.mark"></span>{{ look.pill }}</span>
    <span v-if="progress" class="row">
      <span class="bar"><i :style="{ width: progressWidth(progress) }"></i></span>
      <span class="meta mono">{{ progress.done }} of {{ progress.all }}</span>
    </span>
    <span v-else class="meta">no plan yet</span>
    <span class="grow"></span>
    <button class="btn gh" type="button" :disabled="!pieceInView.design" @click="showPaper(pieceInView.design)">
      Design <span class="kbd">d</span>
    </button>
    <button class="btn gh" type="button" :disabled="!pieceInView.plan" @click="showPaper(pieceInView.plan)">
      Plan <span class="kbd">p</span>
    </button>
    <template v-if="!pieceInView.closed">
      <button class="btn" type="button" @click="openRecordForm">Record <span class="kbd">r</span></button>
      <button class="btn gh" type="button" @click="openCloseForm">Close <span class="kbd">Shift C</span></button>
    </template>
  </div>
</template>
