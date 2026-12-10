<script setup lang="ts">
import Shuffle from '@renderer/components/Shuffle.vue'
import { ElButton, ElText } from 'element-plus'
import { ArrowLeft } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="page">
    <Shuffle text="404" shuffle-direction="down" class="display-text" />
    <div class="title">
      <ElText size="large">{{ $t('pageNotFound.title') }}</ElText>
      <ElButton text :icon="ArrowLeft" @click="router.back()">{{ $t('actions.back') }}</ElButton>
    </div>
  </div>
</template>

<style scoped>
@font-face {
  font-family: 'PressStart2P';
  src: url('@renderer/assets/fonts/PressStart2P.ttf');
}

.page {
  width: 100%;
  height: 100%;
}

.display-text {
  font-family: 'PressStart2P';
  width: 100%;
}

.title {
  width: 100%;
  display: grid;
  justify-content: center;
  gap: 8px;
}
</style>
