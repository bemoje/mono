<script setup lang="ts">
import type { Receipt } from '../stores/writeState'

/** What a write that went through said, and that Claude hears of it; the slot ends the note. */
defineProps<{ receipt: Receipt }>()
</script>

<template>
  <div class="code">{{ receipt.said }}</div>
  <p class="meta">
    Claude hears of it with your next chat message. The row leaves Needs you; it stays in the piece's story and in
    Activity.
    <slot></slot>
  </p>
</template>
