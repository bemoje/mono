<script setup lang="ts">
/** What the status bar says of the last `y`, for a moment: what was copied, or that the browser refused. */
defineProps<{ copied: string; failed: boolean }>()
</script>

<template>
  <span v-if="failed" class="c-err">Not copied: the browser refused</span>
  <span v-else-if="copied">Copied {{ copied }}</span>
</template>
