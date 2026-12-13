<script setup lang="ts">
import { SHOWN_FILES_MAX } from '../utils/fileChanges'
import { computed } from 'vue'

/** A commit's files: the first `SHOWN_FILES_MAX`, then how many more there are. */
const props = defineProps<{ files: readonly string[] }>()

const shownFiles = computed(() => {
  return props.files.slice(0, SHOWN_FILES_MAX)
})

const moreFilesCount = computed(() => {
  return props.files.length - shownFiles.value.length
})
</script>

<template>
  <span v-for="file in shownFiles" :key="file" class="mono cut">{{ file }}</span>
  <span v-if="moreFilesCount" class="meta">and {{ moreFilesCount }} more</span>
</template>
