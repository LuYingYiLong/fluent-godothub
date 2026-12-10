<script setup lang="ts">
import { useAppSettings } from '@renderer/composables/useAppSettings'
import { computed } from 'vue'

const { godothubLocale } = useAppSettings()
const godotHubSrc = computed(() =>
  godothubLocale.value === 'en'
    ? 'https://godothub.com/event'
    : `https://godothub.com/${godothubLocale.value}/event`
)
</script>

<template>
  <main class="event-page">
    <iframe ref="Iframe" :src="godotHubSrc" class="event-page__iframe" />
  </main>
</template>

<style scoped>
.event-page {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 0 8px 8px 4px;
  overflow: hidden;
}

.event-page__iframe {
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  border: 1px solid var(--ds-card-border-color-default);
  border-radius: 8px;
}
</style>
