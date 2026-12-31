<script setup lang="ts">
import PaperText from './PaperText.vue'
import type { SiteText } from '../../../src/server/siteTypes'

defineProps<{
  text: SiteText
  /** Set in a line of text, as a title in a row; else it is a block. */
  inline?: boolean
}>()
</script>

<template>
  <PaperText :html="text.html" :inline="inline" />
</template>
