<script setup lang="ts">
import AgentPane from './AgentPane.vue'
import PaperPane from './PaperPane.vue'
import ClosePieceForm from './ClosePieceForm.vue'
import PieceRowPane from './PieceRowPane.vue'
import { computed } from 'vue'
import { selectedRow } from '../stores/piecePageState'
import { openFormName } from '../stores/placeState'
import { paperInView } from '../stores/piecePageState'
import { pieceInView } from '../stores/piecePageState'

/**
 * What the selected row of a piece's page shows in the pane, by its kind: the close form while it is open; an agent
 * (`AgentPane`), a paper (`PaperPane`), or any other row (`PieceRowPane`). Each is keyed by what it shows, so
 * moving to another row is a new pane and nothing of the one before is left in it.
 */
const agent = computed(() => {
  const thing = selectedRow.value?.thing
  return thing?.kind === 'run' ? thing.agent : undefined
})
</script>

<template>
  <ClosePieceForm v-if="openFormName === 'close' && pieceInView" :piece="pieceInView" />
  <AgentPane v-else-if="agent" :key="agent.id" :agent="agent" />
  <PieceRowPane v-else-if="selectedRow" :key="selectedRow.name" :row="selectedRow" />
  <PaperPane v-else-if="paperInView" :key="paperInView.path" :paper="paperInView" />
  <div v-else-if="pieceInView" class="pb"><p class="meta">Nothing is selected.</p></div>
</template>
