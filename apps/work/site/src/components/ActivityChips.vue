<script setup lang="ts">
/** The chips of Activity (by kind; only Decisions is counted), the piece to narrow to, and `/` to find words in the log. */
import type { ActivityChip } from '../stores/activityState'
import { CHIPS } from '../stores/activityState'
import ChipBar from './ChipBar.vue'
import FilterField from './FilterField.vue'
import { NO_PIECE_FILTER } from '../stores/activityState'
import { activeChip } from '../stores/activityState'
import { computed } from 'vue'
import { chipCounts } from '../stores/activityState'
import { pieceFilter } from '../stores/activityState'
import { pieceNameOf } from '../utils/pieceNames'
import { setChip } from '../stores/activityState'
import { setPieceFilter } from '../stores/activityState'
import { setWords } from '../stores/activityState'
import { siteFacts } from '../stores/siteData'
import { filterWords } from '../stores/activityState'

const pieces = computed(() => {
  return (siteFacts.value?.pieces ?? []).map((one) => {
    return { handle: one.handle, label: `${pieceNameOf(one)} ${one.title}` }
  })
})

function countClassOf(id: ActivityChip): string | undefined {
  return id === 'decision' ? 'mono c-idle' : undefined
}

function pickPiece(event: Event): void {
  // The cast holds because the listener is the select's own
  setPieceFilter((event.target as HTMLSelectElement).value)
}
</script>

<template>
  <div class="tools">
    <ChipBar
      :chips="CHIPS"
      :active="activeChip"
      :counts="chipCounts"
      :count-class-of="countClassOf"
      @choose="setChip" />
    <span class="grow"></span>
    <span :class="['chip pick', { on: pieceFilter }]">
      <select aria-label="Show one piece" :value="pieceFilter" @change="pickPiece">
        <option value="">Every piece</option>
        <option v-for="each in pieces" :key="each.handle" :value="each.handle">{{ each.label }}</option>
        <option :value="NO_PIECE_FILTER">No piece</option>
      </select>
      <span aria-hidden="true">&#9662;</span>
    </span>
    <FilterField verb="find" :words="filterWords" @change="setWords" />
  </div>
</template>
