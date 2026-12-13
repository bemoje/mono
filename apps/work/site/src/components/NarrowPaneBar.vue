<script setup lang="ts">
import { closePane } from '../stores/narrowState'
import { listName } from '../stores/narrowState'
import { position } from '../stores/narrowState'

/** The head of a narrow window's pane screen: back to the list, and where the thing is in it. Hidden while wide. */
</script>

<template>
  <div class="nbar">
    <button class="btn gh" type="button" @click="closePane">&lsaquo; {{ listName }}</button>
    <span v-if="position" class="meta push">{{ position.at }} of {{ position.of }}</span>
  </div>
</template>
