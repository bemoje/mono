<script setup lang="ts">
import AgentPane from './AgentPane.vue'
import PaperPane from './PaperPane.vue'
import CloseWorkForm from './CloseWorkForm.vue'
import WorkRowPane from './WorkRowPane.vue'
import { selectedAgent } from '../stores/workPageState'
import { selectedRow } from '../stores/workPageState'
import { openFormName } from '../stores/placeState'
import { paperInView } from '../stores/workPageState'
import { workInView } from '../stores/workPageState'

/**
 * What the selected row of the page of a work or a task shows in the pane, by its kind: the close form while it is open; an agent
 * (`AgentPane`), a paper (`PaperPane`), or any other row (`WorkRowPane`). Each is keyed by what it shows, so
 * moving to another row is a new pane and nothing of the one before is left in it.
 */
</script>

<template>
  <CloseWorkForm v-if="openFormName === 'close' && workInView" :item="workInView" />
  <AgentPane v-else-if="selectedAgent" :key="selectedAgent.id" :agent="selectedAgent" />
  <PaperPane v-else-if="paperInView" :key="paperInView.path" :paper="paperInView" />
  <WorkRowPane v-else-if="selectedRow" :key="selectedRow.name" :row="selectedRow" />
  <div v-else-if="workInView" class="pb"><p class="meta">Nothing is selected.</p></div>
</template>
