<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { asked } from '../stores/reportContent'
import { computed } from 'vue'
import { inputs } from '../stores/reportContent'
import { makeAll } from '../stores/reportState'
import { makeSelected } from '../stores/reportState'
import { selectedReport } from '../stores/reportState'
import { sendInput } from '../stores/reportContent'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'

const PLACEHOLDERS = { query: 'a tag query: ts !test lib', file: 'a file, from the root' } as const

const field = useTemplateRef<HTMLInputElement>('field')

const askedReport = computed(() => {
  return selectedReport.value?.kind === 'asked' ? selectedReport.value : undefined
})

const makeWords = computed(() => {
  return selectedReport.value?.isMissing ? 'Make' : 'Make again'
})

const isAsking = computed(() => {
  return asked[askedReport.value?.name ?? '']?.state === 'asking'
})

function send(): void {
  if (askedReport.value) {
    void sendInput(askedReport.value.name)
  }
}

function focusInput(): boolean {
  field.value?.focus()
  return Boolean(field.value)
}

function onInput(event: Event): void {
  // The cast holds because the listener is the input's own
  inputs[askedReport.value?.name ?? ''] = (event.target as HTMLInputElement).value
}

useKeys('report', {
  makeReport: makeSelected,
  makeAll: () => {
    makeAll()
  },
  askInput: focusInput,
})
</script>

<template>
  <div class="tools">
    <form v-if="askedReport" class="row grow" @submit.prevent="send">
      <input
        ref="field"
        class="in ask"
        type="text"
        autocomplete="off"
        spellcheck="false"
        :aria-label="`The input of ${askedReport.title}`"
        :placeholder="PLACEHOLDERS[askedReport.input ?? 'file']"
        :value="inputs[askedReport.name] ?? ''"
        @input="onInput" />
      <button class="btn" type="submit" :disabled="isAsking">
        Ask <KeyCap scope="report" action="askInput" />
      </button>
    </form>
    <button v-else-if="selectedReport" class="btn" type="button" @click="makeSelected">
      {{ makeWords }} <KeyCap scope="report" action="makeReport" />
    </button>
    <span v-if="!askedReport" class="grow"></span>
    <button class="btn gh" type="button" @click="makeAll">
      Make all again <KeyCap scope="report" action="makeAll" />
    </button>
  </div>
</template>
