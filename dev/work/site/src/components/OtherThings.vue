<script setup lang="ts">
import GateTail from './GateTail.vue'
import KeyCap from './KeyCap.vue'
import MarkdownText from './MarkdownText.vue'
import QuestionCard from './QuestionCard.vue'
import SaidList from './SaidList.vue'
import SettleActions from './SettleActions.vue'
import type { SiteFront } from '../../../src/server/siteTypes'
import type { SiteLawMatter } from '../../../src/server/siteTypes'
import type { SiteLeftOpen } from '../../../src/server/siteTypes'
import { computed } from 'vue'
import { countOf } from '../../../src/countOf'
import { hrefOf } from '../stores/placeState'
import { nowMs } from '../stores/shellData'
import { openRecordForm } from '../stores/recordState'
import { ref } from 'vue'
import { shortSha } from '../utils/workNames'
import { untilText } from '../utils/times'

const props = defineProps<{ front: SiteFront }>()

const LEFT_WORDS = { deferred: 'Put off', blocked: 'Blocked', found: 'Found' } as const

const isSaidShown = ref(false)

const proposals = computed(() => {
  return props.front.laws.filter((matter): matter is Extract<SiteLawMatter, { kind: 'proposal' }> => {
    return matter.kind === 'proposal'
  })
})

const doubtsAndBreaches = computed(() => {
  return props.front.laws.filter((matter): matter is Extract<SiteLawMatter, { kind: 'doubt' | 'breach' }> => {
    return matter.kind !== 'proposal'
  })
})

const saidWords = computed(() => {
  const { notes, decisions } = props.front.said
  return `${countOf(notes, 'note')}, ${countOf(decisions, 'decision')}`
})

function noteOf(left: SiteLeftOpen): string {
  if (!left.note) {
    return ''
  }
  return left.kind === 'deferred' ? `until ${untilText(nowMs.value, left.note)}` : `in ${left.note}`
}
</script>

<template>
  <section class="sec">
    <div class="row">
      <h2 class="lbl">Other things</h2>
      <button class="btn small push" type="button" @click="openRecordForm">
        Record <KeyCap scope="everywhere" action="record" />
      </button>
    </div>
    <div class="card other-card">
      <div class="other">
        <b>Not pushed</b>
        <span v-if="!front.notPushed.isKnown">not known: there is no dev of the origin to compare with</span>
        <span v-else-if="!front.notPushed.count"
          >nothing: dev is at <span class="mono c-done">{{ shortSha(front.notPushed.head) }}</span>, as the
          origin</span
        >
        <details v-else>
          <summary>{{ countOf(front.notPushed.count, 'commit') }} of dev</summary>
          <p v-for="commit in front.notPushed.commits" :key="commit.sha">
            <span class="mono">{{ shortSha(commit.sha) }}</span> {{ commit.subject }}
          </p>
          <p v-if="front.notPushed.count > front.notPushed.commits.length" class="meta">
            and {{ front.notPushed.count - front.notPushed.commits.length }} older
          </p>
        </details>
      </div>
      <GateTail v-for="gate in front.gates" :key="gate.run" :gate="gate" />
      <div v-if="front.leftOpen.length" class="other">
        <b>Left open</b> <span>{{ front.leftOpen.length }}</span>
        <div v-for="left in front.leftOpen" :key="left.id" class="matter">
          <span class="meta">
            {{ LEFT_WORDS[left.kind] }} {{ noteOf(left) }}
            <template v-if="left.work">
              of <a class="link mono" :href="hrefOf('work', left.work.name)">{{ left.work.name }}</a>
            </template>
          </span>
          <MarkdownText :text="left.text" />
          <SettleActions
            :id="left.id"
            kind="leftOpen"
            :start-asked-at="left.startAskedAt"
            :started-as="left.startedAs" />
        </div>
      </div>
      <div class="other">
        <b>Of no work</b>
        <button
          class="link"
          type="button"
          :aria-expanded="isSaidShown"
          :disabled="!front.said.newest.length"
          @click="isSaidShown = !isSaidShown">
          {{ saidWords }}
        </button>
        <SaidList v-if="isSaidShown" :said="front.said.newest" />
      </div>
      <div v-if="doubtsAndBreaches.length" class="other">
        <b>Laws</b>
        <div v-for="matter in doubtsAndBreaches" :key="matter.id" class="matter">
          <span :class="['meta', matter.kind === 'breach' ? 'c-err' : 'c-doubt']">
            <a v-if="matter.law" class="link mono" :href="`#/${matter.law.address}`">{{ matter.law.name }}</a>
            {{ matter.kind === 'breach' ? 'was broken' : 'is in doubt' }}
          </span>
          <template v-if="matter.kind === 'breach'">
            <MarkdownText :text="matter.what" />
            <div class="ink2">Done about it: <MarkdownText inline :text="matter.done" /></div>
          </template>
          <MarkdownText v-else :text="matter.missing" />
          <SettleActions :id="matter.id" :kind="matter.kind" />
        </div>
      </div>
    </div>
    <QuestionCard v-for="proposal in proposals" :key="proposal.id" :proposal="proposal" />
  </section>
</template>
