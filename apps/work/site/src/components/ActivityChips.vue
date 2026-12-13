<script setup lang="ts">
import { CHIPS } from '../stores/activityState'
import FilterField from './FilterField.vue'
import { NO_PIECE_FILTER } from '../stores/activityState'
import { activeChip } from '../stores/activityState'
import { computed } from 'vue'
import { chipCounts } from '../stores/activityState'
import { selectNextChip } from '../stores/activityState'
import { pieceFilter } from '../stores/activityState'
import { setChip } from '../stores/activityState'
import { setPieceFilter } from '../stores/activityState'
import { setWords } from '../stores/activityState'
import { siteFacts } from '../stores/siteData'
import { useKeys } from '../composables/useKeys'
import { filterWords } from '../stores/activityState'

/** The chips of Activity (by kind), the piece to narrow to, and `/` to find words in the log. */
const pieces = computed(() => {
  return (siteFacts.value?.pieces ?? []).map((one) => {
    return { handle: one.handle, label: `w-${one.number} ${one.title}` }
  })
})

function pickPiece(event: Event): void {
  setPieceFilter((event.target as HTMLSelectElement).value)
}

useKeys('list', { nextChip: selectNextChip })
</script>

<template>
  <div class="tools">
    <button
      v-for="each in CHIPS"
      :key="each.id"
      type="button"
      :class="['chip', { on: activeChip === each.id }]"
      :aria-pressed="activeChip === each.id"
      @click="setChip(each.id)">
      {{ each.label }}
      <span v-if="each.id === 'decision'" class="mono c-idle">{{ chipCounts.get('decision') ?? 0 }}</span>
    </button>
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
