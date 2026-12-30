<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { backLabel } from '../stores/paneHeadState'
import { goBackFromPane } from '../stores/paneHeadState'
import { isBackToLists } from '../stores/paneHeadState'
import { selectedPosition } from '../stores/paneHeadState'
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
