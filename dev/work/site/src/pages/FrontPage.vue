<script setup lang="ts">
import AgentRows from '../components/AgentRows.vue'
import OtherThings from '../components/OtherThings.vue'
import QuestionCard from '../components/QuestionCard.vue'
import RecordPane from '../components/RecordPane.vue'
import WorkTable from '../components/WorkTable.vue'
import { addressName } from '../stores/placeState'
import { front } from '../stores/frontData'
import { openFormName } from '../stores/placeState'
import { useScrollToTarget } from '../composables/useScrollToTarget'

useScrollToTarget(
  () => {
    return addressName.value ? `question-${addressName.value}` : ''
  },
  () => {
    return Boolean(front.value)
  }
)
</script>

<template>
  <div v-if="openFormName === 'record'" class="card formbox"><RecordPane /></div>
  <p v-if="!front" class="meta">Loading.</p>
  <template v-else>
    <section class="sec">
      <h2 class="lbl c-attn">
        Waiting for you <span>{{ front.questions.length }}</span>
      </h2>
      <QuestionCard v-for="question in front.questions" :key="question.id" :question="question" />
      <p v-if="!front.questions.length" class="card nothing">Nothing waits for you.</p>
    </section>
    <div class="cols">
      <div class="col-main">
        <WorkTable :works="front.works" :agents="front.agents" />
      </div>
      <div class="col-side">
        <AgentRows :agents="front.agents" :step-bounds="front.stepBounds" />
        <OtherThings :front="front" />
      </div>
    </div>
  </template>
</template>
