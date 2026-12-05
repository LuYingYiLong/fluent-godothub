<script setup lang="ts">
import type { WorkCardData } from '@renderer/types/godothub'
import { getGodothubWorkImageUrl } from '@renderer/utils/utils'
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { Border, TextBlock } from 'winuionweb'

const props = defineProps<{ work: WorkCardData }>()
const emit = defineEmits<{ click: [work: WorkCardData] }>()

const detailsRoute = computed<RouteLocationRaw>(() => {
  const segments = props.work.canonicalPath.split('/').filter(Boolean)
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
          class="work-cover"
          :src="getGodothubWorkImageUrl(props.work.id, props.work.cover_image)"
          :alt="props.work.title"
          draggable="false"
        />
        <div class="work-footer">
          <TextBlock
            :Text="props.work.title"
            FontSize="18"
            MaxLines="1"
            TextTrimming="CharacterEllipsis"
            FontWeight="SemiBold"
          />
          <TextBlock
            :Text="props.work.short_description"
            FontSize="14"
            MaxLines="2"
            Foreground="{ThemeResource TextFillColorTertiaryBrush}"
            TextWrapping="Wrap"
            TextTrimming="CharacterEllipsis"
          />
          <div class="work-card-meta">
            <TextBlock
              :Text="props.work.author_name"
              FontSize="14"
              Foreground="{ThemeResource TextFillColorSecondaryBrush}"
            />
            <TextBlock
              v-if="props.work.version"
              :Text="`v${props.work.version}`"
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

.work-card-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
  opacity: 0.72;
}
</style>
