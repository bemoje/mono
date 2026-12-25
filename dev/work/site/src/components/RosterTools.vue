<script setup lang="ts">
/** The filter of the Tasks list and of the Works list. */
import FilterField from './FilterField.vue'
import { filterWords } from '../stores/rosterState'
import { setWords } from '../stores/rosterState'
</script>

<template>
  <div class="tools">
    <span class="grow"></span>
    <FilterField verb="filter" :words="filterWords" @change="setWords" />
  </div>
</template>
