<script setup lang="ts">
import { getSavedWorks } from '@renderer/api/works'
import { SavedWorksResponse } from '@shared/godothub/works'
import { ElScrollbar, ElSkeleton, ElAlert, ElSegmented, ElEmpty } from 'element-plus'
import { onMounted, ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import log from 'electron-log'
import { ZodError } from 'zod'
import WorkCard from '@renderer/components/WorkCard.vue'

const { t } = useI18n()
const savedTypeOptions = computed<Array<{ label: string; value: string }>>(() => [
  {
    label: t('bookmarks.savedWorks'),
    value: 'saved-works'
  },
  {
    label: t('bookmarks.savedTopics'),
    value: 'saved-topics'
  }
])
const selectedSavedType = ref<string>('saved-works')

const savedWorks = ref<SavedWorksResponse | null>(null)
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')

async function loadSavedWorks(): Promise<void> {
  try {
    savedWorks.value = await getSavedWorks()
  } catch (error) {
    if (error instanceof ZodError) {
      errorMessage.value = 'bookmarks.messages.validationFailed'
      log.error('Saved works response validation failed', error.issues)
    } else {
      errorMessage.value = 'bookmarks.messages.loadFailed'
      log.error('Failed to load saved works', error)
    }
  } finally {
    loading.value = false
  }
}

function handleBookmarkRemoved(workId: string): void {
  if (!savedWorks.value) return

  savedWorks.value = {
    ...savedWorks.value,
    data: {
      ...savedWorks.value.data,
      items: savedWorks.value.data.items.filter((item) => item.id !== workId)
    }
  }
}

onMounted(loadSavedWorks)
</script>

<template>
  <ElScrollbar mask="top">
    <ElSkeleton v-if="loading" :rows="5" animated />
    <ElAlert
      v-else-if="errorMessage"
      type="error"
      show-icon
      :closable="false"
      :title="t(errorMessage)"
    />
    <main class="bookmarks__page">
      <ElSegmented
        v-model="selectedSavedType"
        :options="savedTypeOptions"
        class="bookmarks__options"
      />
      <div v-if="savedWorks && selectedSavedType === 'saved-works'">
        <div v-if="savedWorks.data.items.length !== 0" class="bookmarks__grid">
          <WorkCard
            v-for="item in savedWorks.data.items"
            :key="item.id"
            :work="item"
            show-remove-bookmark
            @bookmark-removed="handleBookmarkRemoved"
          />
        </div>
        <ElEmpty v-else />
      </div>
      <div v-if="selectedSavedType === 'saved-topics'">
        <ElEmpty />
      </div>
    </main>
  </ElScrollbar>
</template>

<style scoped>
.bookmarks__page {
  padding: 24px;
  display: grid;
  gap: 12px;
}

.bookmarks__options {
  max-width: 25vw;
}

.bookmarks__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 12px;
}
</style>
