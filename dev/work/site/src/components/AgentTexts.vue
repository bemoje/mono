<script setup lang="ts">
import MarkdownText from './MarkdownText.vue'
import type { SiteAgentTexts } from '../../../src/server/siteTypes'
import type { SiteWorkAgent } from '../../../src/server/siteTypes'
import { computed } from 'vue'
import { fetchAgentTexts } from '../api/siteApi'
import { fullTime } from '../utils/times'
import { nowMs } from '../stores/shellData'
import { reactive } from 'vue'
import { shallowRef } from 'vue'
import { timeText } from '../utils/times'
import { useLoaded } from '../composables/useLoaded'
import { watch } from 'vue'

// An agent's brief, what the lead told it since and its report, asked for as
// this is shown, and again when there is more of them.
const props = defineProps<{ agent: SiteWorkAgent }>()

type Part = 'brief' | 'told' | 'report'

const { loaded, load } = useLoaded<SiteAgentTexts>()
// Kept while they are asked for again
const texts = shallowRef<SiteAgentTexts>()
const hidden = reactive(new Set<Part>())

const hasTexts = computed(() => {
  const { hasBrief, hasReport, toldCount } = props.agent
  return hasBrief || hasReport || toldCount > 0
})

const parts = computed(() => {
  const value = texts.value
  return [
    { part: 'brief', title: 'Brief', text: value?.brief },
    { part: 'told', title: 'Told since', text: value?.told.length ? value.told : undefined },
    { part: 'report', title: 'Report', text: value?.report },
  ] as const
})

function toggle(part: Part): void {
  if (hidden.has(part)) {
    hidden.delete(part)
  } else {
    hidden.add(part)
  }
}

watch(
  () => {
    const { id, hasBrief, hasReport, toldCount } = props.agent
    return `${id} ${hasBrief} ${hasReport} ${toldCount}`
  },
  () => {
    if (hasTexts.value) {
      load((signal) => {
        return fetchAgentTexts(props.agent.id, signal)
      })
    }
  },
  { immediate: true }
)

watch(loaded, (now) => {
  if (now.state === 'ready') {
    texts.value = now.value
  }
})
</script>

<template>
  <p v-if="!hasTexts" class="meta">No brief and no report are kept of it.</p>
  <p v-else-if="loaded.state === 'failed'" class="c-err">They are not read: {{ loaded.said }}.</p>
  <p v-else-if="!texts" class="meta">Loading.</p>
  <template v-for="{ part, title, text } in parts" :key="part">
    <div v-if="text" class="col agent-text">
      <div class="row">
        <span class="lbl">{{ title }}</span>
        <button class="btn small" type="button" :aria-expanded="!hidden.has(part)" @click="toggle(part)">
          {{ hidden.has(part) ? 'Show' : 'Hide' }}
        </button>
      </div>
      <template v-if="!hidden.has(part)">
        <template v-if="'html' in text">
          <MarkdownText class="text-box" :text="text" />
        </template>
        <div v-for="(told, at) in text" v-else :key="at" class="text-box">
          <span class="mono quiet" :title="fullTime(told.at)">{{ timeText(nowMs, told.at) }}</span>
          <MarkdownText :text="told" />
        </div>
      </template>
    </div>
  </template>
</template>
