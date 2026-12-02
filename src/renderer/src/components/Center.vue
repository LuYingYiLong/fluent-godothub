<script setup lang="ts">
import { LatestGameItem, LatestGamesResponse } from '@renderer/types/godothub'
import axios from 'axios'
import { onMounted, ref } from 'vue'
import { Button, GridView, ProgressRing, SelectorBar, SelectorBarItem, TextBlock } from 'winuionweb'

const items = ref<LatestGameItem[]>([])
const loading = ref<boolean>(true)

async function getLatestGames(): Promise<LatestGamesResponse> {
  const { data } = await axios.request<LatestGamesResponse>({
    method: 'GET',
    url: '/api/public/catalog/feed',
    params: {
      locale: 'zh',
      limit: 8,
      category: 'game',
      sortBy: 'latest_published'
    }
  })
  return data
}

function getWorkCoverImageUrl(item: LatestGameItem): string {
  return `https://s1.godothub.com/s/pb/pbc_works_0001/${item.work.id}/${item.work.cover_image}`
}

onMounted(async () => {
  try {
    const data = await getLatestGames()
    items.value = data.items
  } catch (error) {
    console.error('Failed to load latest games', error)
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
      <TextBlock Text="最新游戏" FontSize="28" HorizontalAlignment="Left" />
      <Button Content="查看更多" Style="{StaticResource SubtleButtonStyle}" />
    </div>
    <ProgressRing v-if="loading" />
    <GridView v-else class="latest-games-grid" SelectionMode="None">
      <article v-for="item in items" :key="item.work.id" class="game-card">
        <img class="game-cover" :src="getWorkCoverImageUrl(item)" :alt="item.work.title" />
        <div class="game-footer">
          <TextBlock
            class="game-title"
            :Text="item.work.title"
            FontSize="16"
            MaxLines="1"
            TextTrimming="CharacterEllipsis"
          />
          <TextBlock
            class="game-description"
            :Text="item.work.short_description"
            FontSize="12"
            MaxLines="2"
            TextWrapping="Wrap"
            TextTrimming="CharacterEllipsis"
          />
          <div class="game-card-meta">
            <TextBlock :Text="item.work.author_name" FontSize="12" />
            <TextBlock :Text="`v${item.work.version}`" FontSize="12" />
          </div>
        </div>
      </article>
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

:deep(.game-title) {
  margin-top: 10px;
  font-weight: 800;
}

:deep(.game-description) {
  margin-top: 6px;
  opacity: 0.72;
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
