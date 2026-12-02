<script setup lang="ts">
interface Props {
  title: string
  description: string
}

defineProps<Props>()
</script>

<template>
  <main class="placeholder-page">
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
  </main>
</template>

<style scoped>
.placeholder-page {
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 32px;
  overflow: auto;
}

h1 {
  margin-bottom: 8px;
  font-size: 28px;
  font-weight: 600;
}

p {
  color: var(--text-secondary, #8c8c8c);
}
</style>
