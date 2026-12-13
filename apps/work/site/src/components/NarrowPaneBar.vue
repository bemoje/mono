<script setup lang="ts">
import { closePane } from '../stores/narrowState'
import { backLabel } from '../stores/paneHeadState'
import { selectedPosition } from '../stores/paneHeadState'

/** The head of a narrow window's pane screen: back to the list, and where the thing is in it. Hidden while wide. */
</script>

<template>
  <div class="nbar">
    <button class="btn gh" type="button" @click="closePane">&lsaquo; {{ backLabel }}</button>
    <span v-if="selectedPosition" class="meta push">{{ selectedPosition.at }} of {{ selectedPosition.of }}</span>
  </div>
</template>
