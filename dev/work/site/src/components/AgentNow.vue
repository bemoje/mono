<script setup lang="ts">
import GateTail from './GateTail.vue'
import type { SiteWorkAgent } from '../../../src/server/siteTypes'
import StepDot from './StepDot.vue'
import { computed } from 'vue'
import { fullTime } from '../utils/times'
import { nowMs } from '../stores/shellData'
import { sinceText } from '../utils/times'
import { timeText } from '../utils/times'

// What a running agent is at: its step, the two before, what it waits for and
// its gate.
const props = defineProps<{ agent: SiteWorkAgent }>()

const now = computed(() => {
  return props.agent.now
})
</script>

<template>
  <div v-if="now" class="agent-now">
    <div class="row wrap">
      <StepDot :dot="now.step.dot" />
      <b>{{ agent.model ?? agent.role }}</b>
      <span class="step-now">{{ now.step.what }}</span>
      <span class="push mono quiet">step {{ sinceText(nowMs, now.step.since) }}</span>
    </div>
    <p v-for="did in agent.before" :key="`${did.at}${did.what}`" class="ink2">
      <span class="mono quiet" :title="fullTime(did.at)">{{ timeText(nowMs, did.at) }}</span> {{ did.what }}
    </p>
    <p v-if="now.wait" class="c-attn">Waits for {{ now.wait.on }}, {{ sinceText(nowMs, now.wait.since) }}.</p>
    <GateTail v-if="now.gate" :key="now.gate.run" :gate="now.gate" />
  </div>
</template>
