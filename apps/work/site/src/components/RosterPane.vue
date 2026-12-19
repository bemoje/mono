<script setup lang="ts">
/** What the selected row of the Tasks list or of the Works list shows in the pane: the task or work, read (`WorkSummary`). */
import WorkSummary from './WorkSummary.vue'
import { kindInView } from '../stores/rosterState'
import { selectedRow } from '../stores/rosterState'
</script>

<template>
  <WorkSummary v-if="selectedRow" :key="selectedRow.name" :item="selectedRow.item" />
  <div v-else class="pb">
    <p class="meta">Nothing is selected: no {{ kindInView }} is open or closed this week.</p>
  </div>
</template>
