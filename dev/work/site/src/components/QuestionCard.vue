<script setup lang="ts">
import AnswerForm from './AnswerForm.vue'
import MarkdownText from './MarkdownText.vue'
import type { SiteLawMatter } from '../../../src/server/siteTypes'
import type { SiteQuestion } from '../../../src/server/siteTypes'
import { computed } from 'vue'
import { fullTime } from '../utils/times'
import { hrefOf } from '../stores/placeState'
import { nowMs } from '../stores/shellData'
import { timeText } from '../utils/times'

// A question or a law proposal: both are answered by their number.
const props = defineProps<{
  question?: SiteQuestion
  proposal?: Extract<SiteLawMatter, { kind: 'proposal' }>
  /** On the page of its own work, which it then does not name. */
  isOfPage?: boolean
}>()

const PROPOSAL_OPTIONS: Readonly<SiteQuestion['options']> = [
  { say: 'yes', means: { text: 'Make it so.', html: 'Make it so.' }, isPick: true },
  {
    say: 'no',
    means: { text: 'Leave the laws as they are.', html: 'Leave the laws as they are.' },
    isPick: false,
  },
]
const CHANGE_WORDS = { new: 'a new law', change: 'a change of', repeal: 'the repeal of' } as const

const card = computed(() => {
  const { question, proposal } = props
  if (question) {
    const { name, isAction, how, options, why, askedAt, work } = question
    const text = question.question
    return { name, text, why, how, askedAt, work, options, isAction, isProposal: false }
  }
  // There is one of the two
  const { name, text, reason, at } = proposal!
  const asked = { name, text, why: reason, how: undefined, askedAt: at, work: undefined }
  return { ...asked, options: PROPOSAL_OPTIONS, isAction: false, isProposal: true }
})
</script>

<template>
  <section :id="`question-${card.name}`" class="card qcard" tabindex="-1" :aria-label="card.name">
    <div class="qhead">
      <div class="qline">
        <span class="qname mono">{{ card.name }}</span>
        <MarkdownText class="qtext" :text="card.text" />
        <span class="meta">
          <span v-if="proposal">
            proposes {{ CHANGE_WORDS[proposal.change] }}
            <a v-if="proposal.law" class="link mono" :href="`#/${proposal.law.address}`">{{
              proposal.law.name
            }}</a>
          </span>
          {{ ' ' }}
          <span :title="fullTime(card.askedAt)">asked {{ timeText(nowMs, card.askedAt) }}</span>
          <span v-if="question?.rewordedAt" :title="fullTime(question.rewordedAt)"
            >, said anew {{ timeText(nowMs, question.rewordedAt) }}</span
          >
          <template v-if="card.work && !isOfPage"
            >, of <a class="link mono" :href="hrefOf('work', card.work.name)">{{ card.work.name }}</a></template
          >
        </span>
      </div>
      <div v-if="question?.holdsUp" class="meta held-up">
        <span>While open:</span> <MarkdownText inline :text="question.holdsUp" />
      </div>
      <MarkdownText v-if="card.why" class="ink2 why" :text="card.why" />
      <pre v-if="card.how" class="code how">{{ card.how }}</pre>
    </div>
    <AnswerForm
      :name="card.name"
      :options="card.options"
      :is-action="card.isAction"
      :is-proposal="card.isProposal" />
  </section>
</template>
