<script setup lang="ts">
import MarkdownText from './MarkdownText.vue'
import SettleActions from './SettleActions.vue'
import type { SiteLeftOpen } from '../../../src/server/siteTypes'
import type { SiteQuestion } from '../../../src/server/siteTypes'
import type { SiteSaid } from '../../../src/server/siteTypes'
import { computed } from 'vue'
import { fullTime } from '../utils/times'
import { nowMs } from '../stores/shellData'
import { settledHowWords } from '../utils/settlements'
import { timeText } from '../utils/times'
import { untilText } from '../utils/times'
import { whoWords } from '../utils/settlements'

// What was said, the newest first: notes and decisions, and of a work its
// answered questions and what was left open.
const props = defineProps<{
  said: readonly SiteSaid[]
  questions?: readonly SiteQuestion[]
  leftOpen?: readonly SiteLeftOpen[]
}>()

const LEFT_WORDS = { deferred: 'Put off', blocked: 'Blocked', found: 'Found' } as const

type Entry = { readonly key: string; readonly at: string } & (
  { readonly said: SiteSaid } | { readonly question: SiteQuestion } | { readonly left: SiteLeftOpen }
)

const entries = computed((): Entry[] => {
  const all: Entry[] = [
    ...props.said.map((said) => {
      return { key: said.id, at: said.at, said }
    }),
    ...(props.questions ?? []).flatMap((question) => {
      return question.settled ? [{ key: question.id, at: question.settled.at, question }] : []
    }),
    ...(props.leftOpen ?? []).map((left) => {
      return { key: left.id, at: left.at, left }
    }),
  ]
  return all.toSorted((one, other) => {
    return other.at.localeCompare(one.at)
  })
})

function noteOf(left: SiteLeftOpen): string {
  if (!left.note) {
    return ''
  }
  return left.kind === 'deferred' ? `until ${untilText(nowMs.value, left.note)}` : `in ${left.note}`
}

function byWords(by: string): string {
  const who = whoWords(by)
  return `${who.charAt(0).toUpperCase()}${who.slice(1)}`
}
</script>

<template>
  <div v-for="entry in entries" :key="entry.key" class="said-row">
    <span class="mono quiet" :title="fullTime(entry.at)">{{ timeText(nowMs, entry.at) }}</span>
    <div class="col said-body">
      <template v-if="'said' in entry">
        <template v-if="entry.said.kind === 'note'">
          <span class="meta">{{ byWords(entry.said.by) }} noted</span>
          <MarkdownText :text="entry.said.text" />
        </template>
        <template v-else>
          <span class="meta">{{ entry.said.who === 'owner' ? 'Your' : "The lead's" }} decision</span>
          <MarkdownText :text="entry.said.what" />
          <MarkdownText class="ink2" :text="entry.said.why" />
        </template>
      </template>
      <div v-else-if="'question' in entry" :id="`question-${entry.question.name}`" tabindex="-1" class="col">
        <span class="meta"
          ><span class="mono">{{ entry.question.name }}</span
          >, {{ settledHowWords(entry.question.settled!.how) }} by {{ whoWords(entry.question.settled!.by) }}</span
        >
        <MarkdownText :text="entry.question.question" />
        <MarkdownText
          v-if="entry.question.settled!.answer"
          class="answered"
          :text="entry.question.settled!.answer" />
      </div>
      <template v-else>
        <span class="meta">
          {{ LEFT_WORDS[entry.left.kind] }} {{ noteOf(entry.left) }}
          <b v-if="entry.left.settled">{{ settledHowWords(entry.left.settled.how) }}</b>
        </span>
        <MarkdownText :text="entry.left.text" />
        <SettleActions
          v-if="!entry.left.settled"
          :id="entry.left.id"
          kind="leftOpen"
          :start-asked-at="entry.left.startAskedAt"
          :started-as="entry.left.startedAs" />
      </template>
    </div>
  </div>
</template>
