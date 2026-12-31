<script setup lang="ts">
import CommandPalette from './CommandPalette.vue'
import KeysSheet from './KeysSheet.vue'
import { closeOverlay } from '../stores/placeState'
import { overlay } from '../stores/placeState'
</script>

<template>
  <KeysSheet v-if="overlay === 'keys'" @close="closeOverlay" />
  <CommandPalette v-else-if="overlay === 'search'" @close="closeOverlay" />
</template>
