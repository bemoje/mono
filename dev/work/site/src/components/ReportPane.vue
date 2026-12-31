<script setup lang="ts">
import ReportTable from './ReportTable.vue'
import { timeText } from '../utils/times'
import { asked } from '../stores/reportContent'
import { computed } from 'vue'
import { nowMs } from '../stores/shellData'
import { reportMarkOf } from '../utils/reportLook'
import { selectedReport } from '../stores/reportState'
import { storedContent } from '../stores/reportContent'
import { storedFailure } from '../stores/reportContent'

const MS_PER_SECOND = 1000

const report = computed(() => {
  return selectedReport.value
})

const mark = computed(() => {
  return report.value ? reportMarkOf(report.value) : undefined
})

// What the stored report says, once the one read is the selected one's
const content = computed(() => {
  const { name, isMissing } = report.value ?? {}
  return storedContent.value?.name === name && !isMissing ? storedContent.value : undefined
})

const askedNow = computed(() => {
  return report.value?.kind === 'asked' ? asked[report.value.name] : undefined
})

const madeWords = computed(() => {
  const { madeAt, tookMs } = report.value ?? {}
  if (!madeAt) {
    return ''
  }
  return `Made ${timeText(nowMs.value, madeAt)}, in ${((tookMs ?? 0) / MS_PER_SECOND).toFixed(1)} s.`
})

const missingWords = computed(() => {
  if (report.value?.isBeingMade) {
    return 'It is being made.'
  }
  return report.value?.kind === 'slow' ? 'It is made only by its button.' : 'It is not made yet.'
})
</script>

<template>
  <div v-if="!report" class="pb">
    <p class="meta">Loading the reports.</p>
  </div>
  <template v-else>
    <div class="ph">
      <h2 class="q grow cut">{{ report.title }}</h2>
      <span v-if="mark" :class="['pill', `p-${mark.tone}`]"><span :class="mark.mark"></span>{{ mark.text }}</span>
      <span class="ref">{{ report.name }}</span>
    </div>
    <div class="pb">
      <template v-if="report.kind === 'asked'">
        <p v-if="!askedNow" class="meta">Give it its input above.</p>
        <p v-else-if="askedNow.state === 'asking'" class="meta" role="status">Asking.</p>
        <pre v-else-if="askedNow.state === 'failed'" class="said c-err">{{ askedNow.said }}</pre>
        <template v-else>
          <div v-if="askedNow.answer.warning" class="banner p-quiet">
            <span class="text">{{ askedNow.answer.warning }}</span>
          </div>
          <ReportTable
            :key="report.name"
            :name="report.name"
            :columns="report.columns"
            :percents="report.percents"
            :rows="askedNow.answer.rows" />
        </template>
      </template>
      <template v-else>
        <p v-if="madeWords" class="meta">{{ madeWords }}</p>
        <template v-if="report.unwritten">
          <div class="banner p-err"><span>The last making did not write it.</span></div>
          <pre class="said">{{ report.unwritten }}</pre>
        </template>
        <p v-if="report.isMissing" class="meta" role="status">{{ missingWords }}</p>
        <p v-else-if="storedFailure" class="meta c-err">It is not read: {{ storedFailure }}.</p>
        <p v-else-if="!content" class="meta">Loading.</p>
        <pre v-else-if="'error' in content" class="said c-err">{{ content.error }}</pre>
        <template v-else>
          <p v-if="content.note" class="ink2">{{ content.note }}</p>
          <ReportTable
            :key="report.name"
            :name="report.name"
            :columns="report.columns"
            :percents="report.percents"
            :rows="content.rows" />
        </template>
      </template>
    </div>
  </template>
</template>
