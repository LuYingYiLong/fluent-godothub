<script setup lang="ts">
import { ElRow, ElText } from 'element-plus'

const props = defineProps<{ name: string }>()
</script>

<template>
  <div class="content">
    <ElRow>
      <ElText tag="b" class="group-name">{{ props.name }}</ElText>
    </ElRow>
    <div class="group">
      <slot></slot>
    </div>
  </div>
</template>

<style scoped>
.content {
  margin-bottom: 16px;
}

.group-name {
  margin-bottom: 8px;
}

.group {
  display: grid;
  gap: 4px;
}
</style>
