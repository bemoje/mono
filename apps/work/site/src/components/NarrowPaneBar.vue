<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { backLabel } from '../stores/paneHeadState'
import { goBackFromPane } from '../stores/paneHeadState'
import { isBackToLists } from '../stores/paneHeadState'
import { selectedPosition } from '../stores/paneHeadState'

/**
 * The back bar over the pane, and where the thing is in its list: a narrow window's, back to the list; over a row or a
 * form of a work or a task in any window, back to its lists.
 */
</script>

<template>
  <div :class="['nbar', { wide: isBackToLists }]">
    <button class="btn gh" type="button" @click="goBackFromPane">
      <span class="cut">&lsaquo; {{ backLabel }}</span>
      <KeyCap v-if="isBackToLists" scope="work" action="back" />
    </button>
    <span v-if="selectedPosition" class="meta push">{{ selectedPosition.at }} of {{ selectedPosition.of }}</span>
  </div>
</template>
