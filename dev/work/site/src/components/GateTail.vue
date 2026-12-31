<script setup lang="ts">
import type { SiteGate } from '../../../src/server/siteTypes'
import { computed } from 'vue'
import { nextTick } from 'vue'
import { nowMs } from '../stores/shellData'
import { sinceText } from '../utils/times'
import { timeText } from '../utils/times'
import { useGateLog } from '../composables/useGateLog'
import { useTemplateRef } from 'vue'
import { watch } from 'vue'

// The text grows as the gate writes and follows its end unless the reader
// scrolled up. The server is asked only while this is mounted: it is mounted
// anew for another run.
const props = defineProps<{ gate: SiteGate }>()

const NEAR_END_PX = 24
const shownText = useTemplateRef<HTMLElement>('shownText')
const { log, text, failure } = useGateLog(props.gate.run)

const stateWords = computed(() => {
  const { outcome, startedAt, endedAt } = props.gate
  return outcome === 'running'
    ? `running ${sinceText(nowMs.value, startedAt)}`
    : `failed ${timeText(nowMs.value, endedAt ?? startedAt)}`
})

const followWords = computed(() => {
  if (log.value && !log.value.isFound) {
    return 'it ended, and its log is gone'
  }
  return log.value?.isFound && log.value.outcome === 'running' ? 'following live' : 'the end of its log'
})

watch(
  text,
  async () => {
    const shown = shownText.value
    const isAtEnd = !shown || shown.scrollHeight - shown.scrollTop - shown.clientHeight <= NEAR_END_PX
    await nextTick()
    if (shownText.value && isAtEnd) {
      shownText.value.scrollTop = shownText.value.scrollHeight
    }
  },
  { flush: 'pre' }
)
</script>

<template>
  <div class="gate-tail">
    <div class="gate-head">
      <span :class="['dot', gate.outcome === 'running' ? 'pulse' : 'bad']"></span>
      <b>Gate: {{ gate.gate }}</b>
      <span>{{ stateWords }}</span>
      <span class="push quiet">{{ followWords }}</span>
    </div>
    <p v-if="failure" role="alert">Its log is not read: {{ failure }}.</p>
    <pre ref="shownText" class="gate-text mono" tabindex="0" :aria-label="`The log of ${gate.gate}`">{{
      text
    }}</pre>
  </div>
</template>
