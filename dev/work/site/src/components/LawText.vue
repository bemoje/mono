<script setup lang="ts">
import MarkdownText from './MarkdownText.vue'
import { computed } from 'vue'
import { htmlOfText } from '../utils/lawRows'
import { lawBook } from '../stores/lawData'

// A text of the law book, or of what is open about a law, in a line
const props = defineProps<{ text: string }>()

const html = computed(() => {
  return lawBook.value && htmlOfText(lawBook.value, props.text)
})
</script>

<template>
  <MarkdownText v-if="html !== undefined" inline :text="{ text, html }" />
  <template v-else>{{ text }}</template>
</template>
