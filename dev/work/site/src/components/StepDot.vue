<script setup lang="ts">
import type { SiteStep } from '../../../src/server/siteTypes'

defineProps<{ dot: SiteStep['dot'] }>()

// The server says the colour: by how long the step has lasted
const WORDS_OF_DOT: Readonly<Record<SiteStep['dot'], string>> = {
  blue: 'step under way',
  yellow: 'a long step',
  red: 'a very long step',
}
</script>

<template>
  <span :class="['sd', `sd-${dot}`]" role="img" :aria-label="WORDS_OF_DOT[dot]" :title="WORDS_OF_DOT[dot]"></span>
</template>
