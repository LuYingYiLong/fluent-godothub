<script setup lang="ts">
import type { VNode } from 'vue'
import { computed, onActivated, onDeactivated, provide, ref, shallowReactive, watch } from 'vue'
import { routeLocationKey, type RouteLocationNormalizedLoaded } from 'vue-router'

defineOptions({ name: 'RoutePage' })

const props = defineProps<{
  view: VNode
  route: RouteLocationNormalizedLoaded
}>()

const routeSnapshot = shallowReactive({ ...props.route })
const active = ref(true)
const shouldRenderView = computed(() => props.route.meta.isWebPage !== true || active.value)

provide(routeLocationKey, routeSnapshot)

watch(
  () => props.route,
  (route) => {
    if (route.matched[0]?.path === '/settings') Object.assign(routeSnapshot, route)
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
      'route-page--settings': route.matched[0]?.path === '/settings',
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
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  pointer-events: auto;
}

.route-page--community-map {
  overflow: hidden;
  pointer-events: none;
}

.route-page--settings {
  overflow: hidden;
}

.route-page--web {
  overflow: hidden;
}
</style>
