<script setup lang="ts">
defineProps<{ copied: string; failed: boolean }>()
</script>

<template>
  <span v-if="failed" class="c-err">Not copied: the browser refused</span>
  <span v-else-if="copied">Copied {{ copied }}</span>
</template>
