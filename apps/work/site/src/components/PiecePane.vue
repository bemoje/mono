<script setup lang="ts">
import PieceClose from './PieceClose.vue'
import { current } from '../stores/piecePageState'
import { now } from '../stores/workData'
import { openForm } from '../stores/placeState'
import { paper } from '../stores/piecePageState'
import { piece } from '../stores/piecePageState'
import { timeText } from '../utils/ages'

/**
 * What the selected row of a piece's page shows in the pane, by its kind. Task 11 of w-3 gives a run its `AgentPane`
 * (the block for `current.thing.kind === 'run'`) and a paper its `PaperPane` (the block for `paper`); a task, a
 * commit and an event get their own panes there too, in place of the one block of `current`.
 */
</script>

<template>
  <PieceClose v-if="openForm === 'close' && piece" :piece="piece" />
  <template v-else-if="current">
    <div class="ph">
      <span v-if="current.thing.kind === 'task'" class="ref">task {{ current.label }}</span>
      <span v-else-if="current.mono" class="ref">{{ current.mono }}</span>
      <span :class="['pill', `p-${current.tone}`]"><span :class="current.mark"></span>{{ current.pill }}</span>
      <span v-if="current.at" class="meta push">{{ timeText(now, current.at) }}</span>
    </div>
    <div class="pb">
      <p class="q">{{ current.title }}</p>
      <p v-if="current.meta" class="meta">{{ current.meta }}</p>
    </div>
  </template>
  <template v-else-if="paper">
    <div class="ph">
      <span class="ref">paper</span>
      <span class="mono cut">{{ paper.path }}</span>
      <span v-if="paper.bytes !== undefined" class="meta push">{{ paper.bytes }} bytes</span>
    </div>
  </template>
  <div v-else-if="piece" class="pb"><p class="meta">Nothing is selected.</p></div>
</template>
