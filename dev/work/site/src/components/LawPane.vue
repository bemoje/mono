<script setup lang="ts">
import LawFormPane from './LawFormPane.vue'
import LawReading from './LawReading.vue'
import LawRepealPane from './LawRepealPane.vue'
import LawSituationPane from './LawSituationPane.vue'
import { paneForm } from '../stores/lawFormState'
</script>

<template>
  <LawFormPane v-if="paneForm?.kind === 'law'" :key="paneForm.key" :form="paneForm" />
  <LawRepealPane v-else-if="paneForm?.kind === 'repeal'" :key="paneForm.key" :form="paneForm" />
  <LawSituationPane v-else-if="paneForm?.kind === 'situation'" :key="paneForm.key" :form="paneForm" />
  <LawReading v-else />
</template>
