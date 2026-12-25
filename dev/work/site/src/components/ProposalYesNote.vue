<script setup lang="ts">
import { hrefOf } from '../stores/placeState'

/** What a yes to a law proposal does, and where its law is made: `name` is the proposal's row (`Q19`). */
defineProps<{ name: string }>()
</script>

<template>
  A yes records the answer only: the law is made on the
  <a class="link" :href="hrefOf('laws', name)">Laws view</a>.
</template>
