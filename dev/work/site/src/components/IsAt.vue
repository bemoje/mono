<script setup lang="ts">
import MarkdownText from './MarkdownText.vue'
import type { SiteIsAt } from '../../../src/server/siteTypes'
import { computed } from 'vue'
import { nowMs } from '../stores/shellData'
import { shortSha } from '../utils/workNames'
import { untilText } from '../utils/times'

// Where a work, a task, a queued item or a spec is, in words.
const props = defineProps<{ isAt: SiteIsAt }>()

const words = computed(() => {
  const { isAt } = props
  switch (isAt.at) {
    case 'plan': {
      return 'plan'
    }
    case 'subtask': {
      return `${isAt.n} of ${isAt.of}, `
    }
    case 'landing': {
      return 'landing'
    }
    case 'no-definition': {
      return 'no definition'
    }
    case 'hold': {
      const due = isAt.isDue ? ', which has come' : ''
      const asked = isAt.startAskedAt ? ', start asked' : ''
      return `held until ${untilText(nowMs.value, isAt.until)}${due}${asked}`
    }
    case 'queue': {
      return isAt.startedAt ? 'started' : isAt.startAskedAt ? 'start asked' : 'queued'
    }
    case 'spec': {
      return 'spec, not opened'
    }
    case 'task': {
      return 'open'
    }
    case 'end': {
      if (isAt.outcome === 'given-up') {
        return 'given up'
      }
      return isAt.landedAs ? `landed ${shortSha(isAt.landedAs)}` : 'done'
    }
  }
})
</script>

<template>
  <span :title="isAt.at === 'no-definition' ? isAt.problems.join('; ') : undefined"
    >{{ words }}<MarkdownText v-if="isAt.at === 'subtask'" inline :text="isAt.title"
  /></span>
</template>
