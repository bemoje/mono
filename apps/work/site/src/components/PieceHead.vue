<script setup lang="ts">
import { askToClose } from '../stores/piecePageState'
import { computed } from 'vue'
import { now } from '../stores/workData'
import { openRecord } from '../stores/recordState'
import { piece } from '../stores/piecePageState'
import { pieceLook } from '../utils/pieceState'
import { pieceState } from '../utils/pieceState'
import { progressOf } from '../utils/inboxRows'
import { showPaper } from '../stores/piecePageState'
import { site } from '../stores/workData'

/** The head of a piece's page: its handle, title, state and tasks done of all, and what the owner does with it. */
const progress = computed(() => {
  return piece.value ? progressOf(piece.value) : undefined
})

const look = computed(() => {
  return piece.value && site.value
    ? pieceLook(piece.value, pieceState(piece.value, site.value, now.value), progress.value)
    : undefined
})

function widthOf(): string {
  return progress.value ? `${Math.round((progress.value.done / progress.value.all) * 100)}%` : '0%'
}
</script>

<template>
  <div v-if="piece && look" class="phead">
    <span class="ref">w-{{ piece.number }}</span>
    <h1 class="h1">{{ piece.title }}</h1>
    <span :class="['pill', `p-${look.tone}`]"><span :class="look.mark"></span>{{ look.pill }}</span>
    <span v-if="progress" class="row">
      <span class="bar"><i :style="{ width: widthOf() }"></i></span>
      <span class="meta mono">{{ progress.done }} of {{ progress.all }}</span>
    </span>
    <span v-else class="meta">no plan yet</span>
    <span class="grow"></span>
    <button class="btn gh" type="button" :disabled="!piece.design" @click="showPaper(piece.design)">
      Design <span class="kbd">d</span>
    </button>
    <button class="btn gh" type="button" :disabled="!piece.plan" @click="showPaper(piece.plan)">
      Plan <span class="kbd">p</span>
    </button>
    <template v-if="!piece.closed">
      <button class="btn" type="button" @click="openRecord">Record <span class="kbd">r</span></button>
      <button class="btn gh" type="button" @click="askToClose">Close <span class="kbd">Shift C</span></button>
    </template>
  </div>
</template>
