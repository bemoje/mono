<script setup lang="ts">
import { copied } from '../stores/piecePageState'
import { piece } from '../stores/piecePageState'
</script>

<template>
  <template v-if="piece">
    <span v-if="copied">Copied {{ copied }}</span>
    <span><span class="kbd">j</span> <span class="kbd">k</span> move</span>
    <span><span class="kbd">t</span> tasks <span class="kbd">s</span> story</span>
    <span><span class="kbd">d</span> design <span class="kbd">p</span> plan</span>
    <span v-if="!piece.closed"><span class="kbd">Shift C</span> close</span>
    <span><span class="kbd">?</span> all keys</span>
  </template>
</template>
