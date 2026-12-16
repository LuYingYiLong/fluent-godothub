<script setup lang="ts">
import { ElScrollbar, ElSkeleton, ElAlert, ElCard, ElSegmented } from 'element-plus'
import { computed, ref } from 'vue'

const historyTypeOptions = computed<Array<{ key: string; value: string }>>(() => [
  {
    key: '',
    value: ''
  }
])
const selectedHistoryOption = ref<string>('')
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
</script>

<template>
  <ElScrollbar mask="top">
    <ElSkeleton :row="5" animated />
    <ElAlert type="error" show-icon :closable="false" :title="errorMessage" />
    <main class="history__page">
      <ElSegmented v-model="selectedHistoryOption" :options="historyTypeOptions" />
    </main>
  </ElScrollbar>
</template>

<style scoped>
.history__page {
  padding: 24px;
}
</style>
