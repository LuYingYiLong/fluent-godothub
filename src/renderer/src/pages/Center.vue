<script setup lang="ts">
import {
  latestGamesResponseSchema,
  type LatestGameItem,
  type LatestGamesResponse
} from '@renderer/types/godothub'
import axios from 'axios'
import { onMounted, ref } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { ZodError } from 'zod'
import { Button, GridView, ProgressRing, SelectorBar, SelectorBarItem, TextBlock } from 'winuionweb'
import Empty from '../components/Empty.vue'
import { getGodothubWorkImageUrl } from '@renderer/utils.js'

const items = ref<LatestGameItem[]>([])
const errorMessage = ref<string>('')
const loading = ref<boolean>(true)

async function getLatestGames(): Promise<LatestGamesResponse> {
  const { data } = await axios.request<unknown>({
    method: 'GET',
    url: '/api/public/catalog/feed',
    params: {
      locale: 'zh',
      limit: 8,
      category: 'game',
      sortBy: 'latest_published'
    }
  })
  return latestGamesResponseSchema.parse(data)
}

function getWorkDetailsRoute(item: LatestGameItem): RouteLocationRaw {
  const segments = item.work.canonicalPath.split('/').filter(Boolean)

  if (segments.length !== 2) {
    console.error('Invalid work canonicalPath', item.work.canonicalPath)
    return { name: 'games' }
  }

  const [userIdentifier, slug] = segments

  return {
    name: 'work-details',
    params: {
      userIdentifier,
      slug
    }
  }
}

onMounted(async () => {
  try {
    const data = await getLatestGames()
    items.value = data.items
  } catch (error) {
    if (error instanceof ZodError) {
      errorMessage.value = 'GodotHub 返回的数据格式不符合预期'
      console.error('Latest games response validation failed', error.issues)
    } else {
      errorMessage.value = '加载游戏失败，请稍后重试'
      console.error('Failed to load latest games', error)
    }
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="center-content">
    <SelectorBar>
      <SelectorBarItem Text="全部" IsSelected="True" />
      <SelectorBarItem Text="游戏" />
      <SelectorBarItem Text="软件" />
      <SelectorBarItem Text="插件" />
      <SelectorBarItem Text="模板" />
      <SelectorBarItem Text="素材" />
      <SelectorBarItem Text="其他" />
    </SelectorBar>
    <div class="header-action">
      <TextBlock Text="最新游戏" FontSize="28" HorizontalAlignment="Left" FontWeight="SemiBold" />
      <Button Content="查看更多" Style="{StaticResource SubtleButtonStyle}" />
    </div>
    <ProgressRing v-if="loading" />
    <Empty v-else-if="errorMessage" :title="errorMessage" />
    <GridView v-else class="latest-games-grid" SelectionMode="None">
      <RouterLink
        v-for="item in items"
        :key="item.work.id"
        :to="getWorkDetailsRoute(item)"
        class="game-card"
        :aria-label="`查看作品详情：${item.work.title}`"
      >
        <img
          class="game-cover"
          :src="getGodothubWorkImageUrl(item.work.id, item.work.cover_image)"
          :alt="item.work.title"
        />
        <div class="game-footer">
          <TextBlock
            :Text="item.work.title"
            FontSize="18"
            MaxLines="1"
            TextTrimming="CharacterEllipsis"
            FontWeight="SemiBold"
          />
          <TextBlock
            :Text="item.work.short_description"
            FontSize="14"
            MaxLines="2"
            Foreground="{ThemeResource TextFillColorTertiaryBrush}"
            TextWrapping="Wrap"
            TextTrimming="CharacterEllipsis"
          />
          <div class="game-card-meta">
            <TextBlock
              :Text="item.work.author_name"
              FontSize="14"
              Foreground="{ThemeResource TextFillColorSecondaryBrush}"
            />
            <TextBlock
              :Text="`v${item.work.version}`"
              FontSize="14"
              Foreground="{ThemeResource TextFillColorSecondaryBrush}"
            />
          </div>
        </div>
      </RouterLink>
    </GridView>
  </div>
</template>

<style scoped>
.center-content {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  gap: 16px;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 12px;
  overflow: hidden;
}

.header-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.latest-games-grid {
  width: 100%;
  height: 100%;
  min-height: 0;
}

.game-card {
  display: flex;
  flex-direction: column;
  width: 240px;
  min-height: 240px;
  overflow: hidden;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
}

.game-card:focus-visible {
  outline: 2px solid var(--accent-fill-color-default, #0078d4);
  outline-offset: 2px;
}

.game-cover {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 6px 6px 0 0;
}

.game-footer {
  padding: 0 10px 10px 10px;
}

.game-card-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
  opacity: 0.72;
}
</style>
