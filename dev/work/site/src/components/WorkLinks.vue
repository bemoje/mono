<script setup lang="ts">
import MarkdownText from './MarkdownText.vue'
import PaperText from './PaperText.vue'
import type { SiteWorkPage } from '../../../src/server/siteTypes'
import { computed } from 'vue'
import { hrefOf } from '../stores/placeState'
import { shortSha } from '../utils/workNames'
import { wordsOfHtml } from '../utils/paperHtml'

// The opening of the spec, and everything of the work that has an address.
const props = defineProps<{ work: SiteWorkPage }>()

const landedAs = computed(() => {
  return props.work.isAt.at === 'end' ? props.work.isAt.landedAs : undefined
})

// How it lands, while it has not ended
const landsBy = computed(() => {
  const { work } = props
  if (work.kind !== 'work' || work.isAt.at === 'end' || work.pullRequest) {
    return ''
  }
  const hasOwnerReview = work.subtasks.some((subtask) => {
    return subtask.kind === 'owner-review'
  })
  return hasOwnerReview ? 'a pull request' : 'fast-forward, no pull request'
})
</script>

<template>
  <div class="card links-card">
    <div v-if="work.spec" class="spec">
      <b>Spec</b>
      <PaperText class="spec-text" :html="work.spec.html" />
      <a v-if="!work.spec.isWhole" class="link" :href="hrefOf('work', work.name, work.spec.paper)"
        >Read the whole spec</a
      >
    </div>
    <div class="links">
      <span v-if="work.branch"
        ><b>Branch</b> <span class="mono">{{ work.branch }}</span></span
      >
      <span v-if="work.worktree"
        ><b>Worktree</b> <span class="mono">{{ work.worktree }}</span></span
      >
      <span v-if="work.pullRequest">
        <b>Pull request</b>
        <a :href="work.pullRequest.url" target="_blank" rel="noopener noreferrer"
          >#{{ work.pullRequest.number }}, {{ work.pullRequest.state }}</a
        >
      </span>
      <span v-if="landsBy"><b>Lands by</b> {{ landsBy }}</span>
      <span v-if="landedAs"
        ><b>Landed as</b> <span class="mono">{{ shortSha(landedAs) }}</span></span
      >
      <span v-if="work.cameFrom">
        <b>Came from</b>
        <a v-if="work.cameFrom.address !== undefined" class="mono" :href="`#/${work.cameFrom.address}`">{{
          work.cameFrom.name
        }}</a>
        <span v-else class="mono">{{ work.cameFrom.name }}</span>
        <span v-if="work.cameFrom.title">: <MarkdownText inline :text="work.cameFrom.title" /></span>
      </span>
      <span v-if="work.ledTo.length">
        <b>Led to</b>
        <template v-for="led in work.ledTo" :key="led.name">
          <a
            class="mono"
            :href="`#/${led.address ?? led.name}`"
            :title="led.title && wordsOfHtml(led.title.html)"
            >{{ led.name }}</a
          >
          {{ ' ' }}
        </template>
      </span>
      <span>
        <b>Questions</b>
        <template v-if="!work.questions.length">none</template>
        <template v-for="question in work.questions" :key="question.id">
          <a
            :class="['mono', { 'c-attn': !question.settled }]"
            :href="hrefOf('work', work.name, question.name)"
            :title="wordsOfHtml(question.question.html)"
            >{{ question.name }}</a
          >
          {{ ' ' }}
        </template>
      </span>
      <span class="commits">
        <b>Commits</b>
        <template v-if="!work.commits.length">none</template>
        <template v-for="commit in work.commits" :key="commit.sha">
          <a
            v-if="commit.url"
            class="mono"
            :href="commit.url"
            :title="commit.subject"
            target="_blank"
            rel="noopener noreferrer"
            >{{ shortSha(commit.sha) }}</a
          >
          <span v-else class="mono" :title="commit.subject">{{ shortSha(commit.sha) }}</span>
          {{ ' ' }}
        </template>
      </span>
    </div>
  </div>
</template>
