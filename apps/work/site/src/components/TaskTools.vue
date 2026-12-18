<script setup lang="ts">
/** The filter of the Tasks list. */
import FilterField from './FilterField.vue'
import { filterWords } from '../stores/taskState'
import { setWords } from '../stores/taskState'
</script>

<template>
  <div class="tools">
    <span class="grow"></span>
    <FilterField verb="filter" :words="filterWords" @change="setWords" />
  </div>
</template>
