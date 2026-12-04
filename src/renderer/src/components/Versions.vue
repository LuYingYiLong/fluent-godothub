<script setup lang="ts">
import { onMounted, ref } from 'vue'

const versions = ref({ electron: '', chrome: '', node: '' })

onMounted(async () => {
  versions.value = await window.api.getRuntimeVersions()
})
</script>

<template>
  <ul class="versions">
    <li class="electron-version">Electron v{{ versions.electron }}</li>
    <li class="chrome-version">Chromium v{{ versions.chrome }}</li>
    <li class="node-version">Node v{{ versions.node }}</li>
  </ul>
</template>
