<script setup lang="ts">
import { hrefOf } from '../stores/placeState'

defineProps<{
  /** The proposal's row, as Q19. */
  name: string
}>()
</script>

<template>
  A yes records the answer only: the law is made on the
  <a class="link" :href="hrefOf('laws', name)">Laws view</a>.
</template>
