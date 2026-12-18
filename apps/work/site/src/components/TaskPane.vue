<script setup lang="ts">
/** What the selected row of the Tasks list shows in the pane: the task, read (`WorkSummary`). */
import WorkSummary from './WorkSummary.vue'
import { selectedRow } from '../stores/taskState'
</script>

<template>
  <WorkSummary v-if="selectedRow" :key="selectedRow.name" :item="selectedRow.task" />
  <div v-else class="pb"><p class="meta">Nothing is selected: no task is open or closed this week.</p></div>
</template>
