<script setup lang="ts">
import type { SiteRow } from '../../../src/page/statusPage'
import type { StatusOption } from '../../../src/page/statusPage'
import { formOfProposal } from '../stores/formState'
import { ref } from 'vue'
import { showForm } from '../stores/formState'
import { useWrite } from '../composables/useWrite'

const props = defineProps<{ row: SiteRow }>()

const { busy, error, write } = useWrite()
const words = ref('')

async function answer(text: string): Promise<void> {
  if (await write('/api/answer', { question: props.row.answerAs, answer: text })) {
    words.value = ''
    // A yes makes no law by itself: it opens the form that makes it so
    const { proposal } = props.row.acts ?? {}
    if (proposal && text === 'yes') {
      showForm(formOfProposal(proposal))
    }
  }
}

function wordOf(option: StatusOption): string {
  return option.say ?? option.means
}
</script>

<template>
  <div class="answer">
    <div v-for="(option, index) in row.options" :key="index" class="option">
      <v-btn
        size="small"
        color="primary"
        class="text-none"
        :variant="option.pick ? 'flat' : 'outlined'"
        :disabled="busy"
        @click="answer(wordOf(option))">
        {{ option.say ? `${row.answerAs} ${option.say}` : 'Answer so' }}
      </v-btn>
      <span> {{ option.means }}<span v-if="option.pick" class="dim"> (Claude's pick)</span> </span>
    </div>
    <div class="option">
      <v-btn
        size="small"
        variant="outlined"
        class="text-none"
        :disabled="busy || !words.trim()"
        @click="answer(words)">
        {{ row.answerAs }} ...
      </v-btn>
      <v-text-field
        v-model="words"
        density="compact"
        variant="outlined"
        hide-details
        single-line
        autocomplete="off"
        placeholder="An answer in your own words"
        @keydown.enter="words.trim() && !busy && answer(words)" />
    </div>
    <v-alert v-if="error" type="error" variant="tonal" density="compact">{{ error }}</v-alert>
  </div>
</template>

<style scoped>
.answer {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 900px;
  margin: 4px 0 8px;
}

.option {
  display: grid;
  grid-template-columns: 130px minmax(0, 1fr);
  column-gap: 12px;
  align-items: center;
}
</style>
