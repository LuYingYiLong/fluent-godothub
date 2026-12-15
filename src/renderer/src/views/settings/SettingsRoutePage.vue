<script setup lang="ts">
import { ElScrollbar, type ScrollbarInstance } from 'element-plus'
import { nextTick, onActivated, ref } from 'vue'
import type { VNode } from 'vue'

const props = defineProps<{
  view: VNode
  scrollTop: number
}>()
const emit = defineEmits<{ scroll: [scrollTop: number] }>()
const scrollbarRef = ref<ScrollbarInstance>()

onActivated(() => {
  void nextTick(() => {
    requestAnimationFrame(() => {
      scrollbarRef.value?.update()
      scrollbarRef.value?.setScrollTop(props.scrollTop)
    })
  })
})
</script>

<template>
  <div class="settings-layout__page">
    <ElScrollbar
      ref="scrollbarRef"
      mask="top"
      class="settings-layout__page-scrollbar"
      @scroll="emit('scroll', $event.scrollTop)"
    >
      <div class="settings-layout__page-content">
        <component :is="view" />
      </div>
    </ElScrollbar>
  </div>
</template>

<style scoped>
.settings-layout__page {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.settings-layout__page-scrollbar {
  height: 100%;
}

.settings-layout__page-scrollbar :deep(.el-scrollbar__wrap) {
  overflow-x: hidden;
}

.settings-layout__page-content {
  min-width: 0;
  padding: 24px;
}
</style>
