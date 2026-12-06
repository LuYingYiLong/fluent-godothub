<script setup lang="ts">
import type { WorkCardData } from '@renderer/types/godothub'
import { toGodothubWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { Border, TextBlock } from 'winuionweb'

const props = defineProps<{ work: WorkCardData | WorkCardModel }>()
const emit = defineEmits<{ click: [work: WorkCardData | WorkCardModel] }>()
const { t } = useI18n()
const card = computed(() => ('source' in props.work ? props.work : toGodothubWorkCard(props.work)))
const coverUrl = ref('')
const triedFallback = ref(false)

watch(
  () => [card.value.source, card.value.id, card.value.coverUrl, card.value.fallbackCoverUrl],
  () => {
    coverUrl.value = card.value.coverUrl || card.value.fallbackCoverUrl || ''
    triedFallback.value = !card.value.coverUrl
  },
  { immediate: true }
)

function handleCoverError(): void {
  const fallback = card.value.fallbackCoverUrl
  if (!triedFallback.value && fallback && fallback !== coverUrl.value) {
    triedFallback.value = true
    coverUrl.value = fallback
  } else {
    coverUrl.value = ''
  }
}

const detailsRoute = computed<RouteLocationRaw>(() => {
  const segments = card.value.canonicalPath.split('/').filter(Boolean)
  if (card.value.source === 'godot') {
    const [prefix, userIdentifier, slug] = segments
    if (segments.length !== 3 || prefix !== 'asset' || !userIdentifier || !slug) {
      return { name: 'home' }
    }
    return {
      name: 'catalog-work-details',
      params: { userIdentifier, slug }
    }
  }

  const [userIdentifier, slug] = segments
  if (segments.length !== 2 || !userIdentifier || !slug) return { name: 'home' }

  return { name: 'work-details', params: { userIdentifier, slug } }
})
</script>

<template>
  <RouterLink
    :to="detailsRoute"
    class="work-card"
    draggable="false"
    @dragstart.prevent
    @click="emit('click', props.work)"
  >
    <Border
      class="work-card-panel"
      Padding="0"
      CornerRadius="8"
      BorderThickness="1"
      Background="{ThemeResource ControlFillColorDefaultBrush}"
      BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
    >
      <div class="work-card-content">
        <img
          v-if="coverUrl"
          class="work-cover"
          :src="coverUrl"
          :alt="card.title"
          draggable="false"
          @error="handleCoverError"
        />
        <div
          v-else
          class="work-cover work-cover-placeholder"
          role="img"
          :aria-label="t('workCard.noCover')"
        >
          <TextBlock
            :Text="t('workCard.noCover')"
            Foreground="{ThemeResource TextFillColorSecondaryBrush}"
          />
        </div>
        <div class="work-footer">
          <TextBlock
            :Text="card.title"
            FontSize="18"
            MaxLines="1"
            TextTrimming="CharacterEllipsis"
            FontWeight="SemiBold"
          />
          <TextBlock
            :Text="card.summary"
            FontSize="14"
            MaxLines="2"
            Foreground="{ThemeResource TextFillColorTertiaryBrush}"
            TextWrapping="Wrap"
            TextTrimming="CharacterEllipsis"
          />
          <div v-if="card.authorName || card.version" class="work-card-meta">
            <TextBlock
              v-if="card.authorName"
              :Text="card.authorName"
              FontSize="14"
              Foreground="{ThemeResource TextFillColorSecondaryBrush}"
            />
            <TextBlock
              v-if="card.version"
              :Text="`v${card.version}`"
              FontSize="14"
              Foreground="{ThemeResource TextFillColorSecondaryBrush}"
            />
          </div>
        </div>
      </div>
    </Border>
  </RouterLink>
</template>

<style scoped>
.work-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 240px;
  overflow: hidden;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
}

.work-card:focus-visible {
  outline: 2px solid var(--accent-fill-color-default, #0078d4);
  outline-offset: 2px;
}

.work-card-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.work-card-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.work-cover {
  display: block;
  flex-shrink: 0;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 6px 6px 0 0;
}

.work-footer {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 8px 10px 10px;
}

.work-cover-placeholder {
  display: grid;
  place-items: center;
}

.work-card-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
  opacity: 0.72;
}
</style>
