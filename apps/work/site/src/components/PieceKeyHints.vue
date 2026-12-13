<script setup lang="ts">
import { computed } from 'vue'
import { copied } from '../stores/piecePageState'
import { copyFailed } from '../stores/piecePageState'
import { selectedRow } from '../stores/piecePageState'
import { pieceInView } from '../stores/piecePageState'

const isAgent = computed(() => {
  return selectedRow.value?.thing.kind === 'run' && selectedRow.value.thing.agent !== undefined
})
</script>

<template>
  <template v-if="pieceInView">
    <span v-if="copyFailed" class="c-err">Not copied: the browser refused</span>
    <span v-else-if="copied">Copied {{ copied }}</span>
    <span><span class="kbd">j</span> <span class="kbd">k</span> move</span>
    <span><span class="kbd">t</span> tasks <span class="kbd">s</span> story</span>
    <span><span class="kbd">d</span> design <span class="kbd">p</span> plan</span>
    <span v-if="isAgent"><span class="kbd">Enter</span> brief and report</span>
    <span v-if="!pieceInView.closed"><span class="kbd">r</span> record</span>
    <span v-if="!pieceInView.closed"><span class="kbd">Shift C</span> close</span>
    <span><span class="kbd">?</span> all keys</span>
  </template>
</template>
