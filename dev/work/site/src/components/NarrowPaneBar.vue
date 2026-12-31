<script setup lang="ts">
import { backLabel } from '../stores/paneHeadState'
import { closePane } from '../stores/narrowState'
import { selectedPosition } from '../stores/paneHeadState'
</script>

<template>
  <div class="nbar">
    <button class="btn gh" type="button" @click="closePane">
      <span class="cut">&lsaquo; {{ backLabel }}</span>
    </button>
    <span v-if="selectedPosition" class="meta push">{{ selectedPosition.at }} of {{ selectedPosition.of }}</span>
  </div>
</template>
