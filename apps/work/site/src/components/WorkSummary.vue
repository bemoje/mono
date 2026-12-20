<script setup lang="ts">
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { computed } from 'vue'
import { nowMs } from '../stores/siteData'
import { siteFacts } from '../stores/siteData'
import { workAgentsWords } from '../utils/workLook'

/** What a work or a task says under its head: what is for Claude, its commits, its last gate pass, its agents and decisions. */
const props = defineProps<{ item: SiteWorkOrTask }>()

const decisions = computed(() => {
  return (siteFacts.value?.events ?? []).filter((event) => {
    return event.type === 'decision' && (event.work ?? event.task) === props.item.handle
  })
})

const lastDecision = computed(() => {
  const last = decisions.value.at(-1)
  return last?.type === 'decision' ? last.what : ''
})

const agentsWords = computed(() => {
  return workAgentsWords(props.item, nowMs.value)
})

const lastGatePass = computed(() => {
  return props.item.gatePasses.at(-1)
})
</script>

<template>
  <div class="pb summary">
    <p v-for="line in item.forClaude" :key="line" class="ink2">For Claude: {{ line }}</p>
    <dl class="dl">
      <template v-if="item.commits.length">
        <dt>Commits</dt>
        <dd>{{ item.commits.length }}, the last {{ ago(nowMs, item.commits[0]?.at ?? '') }}</dd>
      </template>
      <template v-if="lastGatePass">
        <dt>Gate</dt>
        <dd>yarn {{ lastGatePass.gate }} passed {{ ago(nowMs, lastGatePass.at) }}</dd>
      </template>
      <dt>Agents</dt>
      <dd>{{ agentsWords }}</dd>
      <template v-if="decisions.length">
        <dt>Decisions</dt>
        <dd>{{ decisions.length }}, the last: {{ lastDecision }}</dd>
      </template>
    </dl>
  </div>
</template>
