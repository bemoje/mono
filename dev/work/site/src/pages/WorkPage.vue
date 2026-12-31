<script setup lang="ts">
import PaperList from '../components/PaperList.vue'
import PaperView from '../components/PaperView.vue'
import QuestionCard from '../components/QuestionCard.vue'
import SaidList from '../components/SaidList.vue'
import type { SitePaper } from '../../../src/server/siteTypes'
import SubtaskTable from '../components/SubtaskTable.vue'
import WorkFiles from '../components/WorkFiles.vue'
import WorkHeading from '../components/WorkHeading.vue'
import WorkLinks from '../components/WorkLinks.vue'
import { addressName } from '../stores/placeState'
import { addressRow } from '../stores/placeState'
import { computed } from 'vue'
import { hrefOf } from '../stores/placeState'
import { sayDeclined } from '../stores/declinedState'
import { selectRow } from '../stores/placeState'
import { useKeys } from '../composables/useKeys'
import { useScrollToTarget } from '../composables/useScrollToTarget'
import { workAnswer } from '../stores/workData'
import { workInView } from '../stores/workData'

const SUBTASK_ROW = /^subtask-\d+$/
const QUESTION_ROW = /^Q\d+$/

// The paper the address names, by its name or its path
const openPaper = computed(() => {
  return workInView.value?.papers.find((paper) => {
    return paper.name === addressRow.value || paper.path === addressRow.value
  })
})

const openQuestions = computed(() => {
  return (workInView.value?.questions ?? []).filter((question) => {
    return !question.settled
  })
})

function targetId(): string {
  const row = addressRow.value
  if (SUBTASK_ROW.test(row)) {
    return row
  }
  if (QUESTION_ROW.test(row)) {
    return `question-${row}`
  }
  return openPaper.value ? 'paper-view' : ''
}

function openPaperOfKind(kind: SitePaper['kind']): boolean {
  const work = workInView.value
  if (!work) {
    return false
  }
  const paper = work.papers.find((one) => {
    return one.kind === kind
  })
  if (!paper) {
    return sayDeclined(`${work.name} has no ${kind}.`)
  }
  selectRow(paper.name)
  return true
}

function closePaper(): boolean {
  if (!openPaper.value) {
    return false
  }
  selectRow('')
  return true
}

useKeys('work', {
  spec: () => {
    return openPaperOfKind('spec')
  },
  design: () => {
    return openPaperOfKind('design')
  },
  plan: () => {
    return openPaperOfKind('plan')
  },
})
useKeys('everywhere', { close: closePaper })
useScrollToTarget(targetId, () => {
  return Boolean(workInView.value)
})
</script>

<template>
  <p v-if="!workAnswer" class="meta">Loading.</p>
  <p v-else-if="!workAnswer.isFound" class="card nothing">
    {{ addressName }} has no page: it was closed more than a week ago, or was never there.
    <a class="link" :href="hrefOf('front')">The front page</a>
  </p>
  <template v-else-if="workInView">
    <WorkHeading :key="workInView.handle" :work="workInView" />
    <QuestionCard v-for="question in openQuestions" :key="question.id" :question="question" is-of-page />
    <WorkLinks :work="workInView" />
    <div class="cols">
      <div class="col-main">
        <PaperView v-if="openPaper" :key="openPaper.path" :paper="openPaper" @close="closePaper" />
        <SubtaskTable :key="workInView.handle" :work="workInView" />
      </div>
      <div class="col-side">
        <WorkFiles :files="workInView.files" />
        <section class="sec">
          <h2 class="lbl">Said in it, by you and the lead</h2>
          <div class="card said-card">
            <SaidList :said="workInView.said" :questions="workInView.questions" :left-open="workInView.leftOpen" />
            <p
              v-if="
                !workInView.said.length &&
                !workInView.leftOpen.length &&
                openQuestions.length === workInView.questions.length
              "
              class="meta">
              Nothing was said.
            </p>
          </div>
        </section>
        <PaperList :papers="workInView.papers" :work-name="workInView.name" :open-path="openPaper?.path" />
      </div>
    </div>
  </template>
</template>
