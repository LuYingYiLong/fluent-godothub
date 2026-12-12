<script setup lang="ts">
import type { Component } from 'vue'
import { computed, onActivated, onDeactivated, provide, ref, shallowReactive, watch } from 'vue'
import { routeLocationKey, type RouteLocationNormalizedLoaded } from 'vue-router'

defineOptions({ name: 'RoutePage' })

const props = defineProps<{
  view: Component
  route: RouteLocationNormalizedLoaded
}>()

const active = ref(true)
const keepAlive = computed(
  () => props.route.meta.keepAlive !== false && props.route.meta.isWebPage !== true
)
const shouldRenderView = computed(() => keepAlive.value || active.value)
const routeSnapshot = shallowReactive({ ...props.route })

provide(routeLocationKey, routeSnapshot)

watch(
  () => props.route,
  (route) => {
    if (!keepAlive.value) Object.assign(routeSnapshot, route)
  },
  { flush: 'sync' }
)

onActivated(() => {
  active.value = true
})

onDeactivated(() => {
  active.value = false
})
</script>

<template>
  <div
    class="route-page"
    :class="{
      'route-page--community-map': route.name === 'community-map',
      'route-page--web': route.meta.isWebPage === true
    }"
  >
    <component :is="view" v-if="shouldRenderView" />
  </div>
</template>

<style scoped>
.route-page {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  flex: 1 1 0;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  pointer-events: auto;
}

.route-page > :deep(*) {
  box-sizing: border-box;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
}

.route-page--community-map {
  overflow: hidden;
  pointer-events: none;
}

.route-page--web {
  overflow: hidden;
}
</style>
