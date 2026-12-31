<script setup lang="ts">
import MarkdownText from './MarkdownText.vue'
import type { SiteFront } from '../../../src/server/siteTypes'
import type { SiteFrontAgent } from '../../../src/server/siteTypes'
import StepDot from './StepDot.vue'
import { nowMs } from '../stores/shellData'
import { sinceText } from '../utils/times'

defineProps<{ agents: readonly SiteFrontAgent[]; stepBounds: SiteFront['stepBounds'] }>()
</script>

<template>
  <section class="sec">
    <h2 class="lbl">
      Agents <span>{{ agents.length }} running</span>
    </h2>
    <div class="card rows-card">
      <component
        :is="agent.work ? 'a' : 'div'"
        v-for="agent in agents"
        :key="agent.id"
        class="arow"
        :href="agent.work ? `#/${agent.work.address}` : undefined">
        <StepDot :dot="agent.step.dot" />
        <b>{{ agent.model ?? 'agent' }}</b>
        <template v-if="agent.work">
          <span class="mono c-run">{{ agent.work.name }}</span>
          <MarkdownText v-if="agent.doing" inline :text="agent.doing" />
        </template>
        <span v-else class="quiet">a lookup, of no work</span>
        <span class="push mono quiet">step {{ sinceText(nowMs, agent.step.since) }}</span>
        <span class="full ink2">
          <span v-if="!agent.work && agent.doing"><MarkdownText inline :text="agent.doing" />: </span
          >{{ agent.step.what }}
          <span v-if="agent.wait" class="c-attn">
            Waits for {{ agent.wait.on }}, {{ sinceText(nowMs, agent.wait.since) }}.</span
          >
          <b v-if="agent.gate" :class="{ 'c-err': agent.gate.outcome === 'failed' }">
            Gate: {{ agent.gate.gate }},
            {{ agent.gate.outcome === 'failed' ? 'failed' : sinceText(nowMs, agent.gate.startedAt) }}</b
          >
        </span>
      </component>
      <p v-if="!agents.length" class="arow meta">No agent runs.</p>
    </div>
    <p v-if="agents.length" class="meta">
      The dot of a step is blue, yellow past {{ stepBounds.yellowAfterMinutes }} min, red past
      {{ stepBounds.redAfterMinutes }}.
    </p>
  </section>
</template>
