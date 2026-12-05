<script setup lang="ts">
import { GodotHubUserRecord, UserWorksResponse } from '@renderer/types/godothub'
import { getGodothubAuthorImageUrl } from '@renderer/utils/utils'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  Border,
  Button,
  Flyout,
  FontIcon,
  Image,
  InfoBar,
  PersonPicture,
  ProgressRing,
  ScrollViewer,
  StackPanel,
  TextBlock
} from 'winuionweb'
import VueQrcode from 'vue-qrcode'
import bilibiliIcon from '@renderer/assets/icons/bilibili.svg'
import steamIcon from '@renderer/assets/icons/steam.svg'
import discordIcon from '@renderer/assets/icons/discord.svg'
import log from 'electron-log/renderer'
import WorkCard from '@renderer/components/WorkCard.vue'

const route = useRoute()
const userIdentifier = computed(() => route.params.userIdentifier ?? '')
const user = ref<GodotHubUserRecord | null>(null)
const isMyself = ref<boolean>(true)
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const userAvatarUrl = ref<string>('')
const works = ref<UserWorksResponse | null>(null)
const avatarWrap = ref<HTMLElement | null>(null)
const avatarSize = ref<number>(256)

// 头像在异步资料加载后才挂载，监听容器引用以连接和清理尺寸观察器
watch(
  avatarWrap,
  (element, _previous, onCleanup) => {
    if (!element) return

    avatarSize.value = element.getBoundingClientRect().width
    const observer = new ResizeObserver(([entry]) => {
      if (entry) avatarSize.value = entry.contentRect.width
    })
    observer.observe(element)
    onCleanup(() => observer.disconnect())
  },
  { flush: 'post' }
)

async function loadProfile(): Promise<void> {
  try {
    user.value = await window.api.auth.refreshUserRecord()
    userAvatarUrl.value = getGodothubAuthorImageUrl(user.value.id, user.value.avatar)
    isMyself.value = String(user.value.number_id) === userIdentifier.value
    works.value = await window.api.work.getUserWorks({
      page: 1,
      perPage: 100,
      sort: '-id'
    })
  } catch (error) {
    errorMessage.value = 'profile.message.failedToLoadProfile'
    user.value = null
    works.value = null
    log.error('Failed to load profile', error)
  } finally {
    loading.value = false
  }
}

const socialLinks = computed(() => [
  { key: 'bilibili', icon: bilibiliIcon, text: 'bilibili', url: user.value?.bilibili_url },
  { key: 'steam', icon: steamIcon, text: 'Steam', url: user.value?.steam_url },
  { key: 'discord', icon: discordIcon, text: 'Discord', url: user.value?.discord_url }
])

function refresh(): void {
  loading.value = true
  errorMessage.value = ''
  loadProfile()
}

function openLink(url: string | null | undefined): void {
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

onMounted(loadProfile)
</script>

<template>
  <ProgressRing
    v-if="loading"
    style="display: flex; align-items: center; justify-content: center"
  />
  <InfoBar
    v-else-if="errorMessage"
    :Title="$t(errorMessage)"
    Message=""
    :IsOpen="true"
    Severity="Error"
    :IsClosable="false"
  >
    <InfoBar.ActionButton>
      <Button :Content="$t('profile.actions.refresh')" :IsEnabled="!loading" @click="refresh" />
    </InfoBar.ActionButton>
  </InfoBar>
  <ScrollViewer
    v-else-if="user && works"
    class="profile-scroll"
    Width="100%"
    Height="100%"
    HorizontalScrollMode="Disabled"
    HorizontalScrollBarVisibility="Disabled"
    VerticalScrollMode="Auto"
    VerticalScrollBarVisibility="Auto"
  >
    <main class="profile-page">
      <article class="profile">
        <StackPanel class="sidebar-column" Spacing="8">
          <div ref="avatarWrap" class="avatar-wrap">
            <PersonPicture
              :Width="avatarSize"
              :Height="avatarSize"
              :ProfilePicture="userAvatarUrl"
            />
            <span class="avatar-status" :class="isMyself ? 'is-online' : 'is-offline'" />
          </div>
          <StackPanel Spacing="4">
            <TextBlock
              Style="{StaticResource TitleTextBlockStyle}"
              :Text="user.name"
              IsTextSelectionEnabled="True"
            />
            <TextBlock
              Style="{StaticResource BodyLargeTextBlockStyle}"
              :Text="user.number_id"
              IsTextSelectionEnabled="True"
            />
            <TextBlock
              FontSize="14"
              MaxLines="4"
              Foreground="{ThemeResource TextFillColorTertiaryBrush}"
              TextWrapping="Wrap"
              TextTrimming="CharacterEllipsis"
              IsTextSelectionEnabled="True"
              :Text="user.bio"
            />
          </StackPanel>
          <Button
            v-if="isMyself"
            Style="{StaticResource AccentButtonStyle}"
            HorizontalAlignment="Stretch"
          >
            <StackPanel Orientation="Horizontal" Spacing="4">
              <FontIcon Glyph="&#xE70F;" />
              <TextBlock :Text="$t('profile.actions.editProfile')" />
            </StackPanel>
          </Button>
          <Button v-if="!isMyself" HorizontalAlignment="Stretch">
            <StackPanel Orientation="Horizontal" Spacing="4">
              <FontIcon Glyph="&#xEB51;" />
              <TextBlock :Text="$t('profile.actions.support')" />
            </StackPanel>
          </Button>
          <Button HorizontalAlignment="Stretch">
            <StackPanel Orientation="Horizontal" Spacing="4">
              <FontIcon Glyph="&#xED14;" />
              <TextBlock :Text="$t('profile.actions.qrcode')" />
            </StackPanel>
            <Button.Flyout>
              <Flyout Placement="Bottom">
                <VueQrcode
                  value="user.number_id"
                  :width="180"
                  error-correction-level="M"
                  type="image/png"
                  :color="{ dark: '#000000ff', light: '#ffffffff' }"
                />
              </Flyout>
            </Button.Flyout>
          </Button>
          <StackPanel Orientation="Horizontal" Spacing="4">
            <FontIcon Glyph="&#xECAF;" />
            <TextBlock :Text="user.country" />
          </StackPanel>
          <Border BorderThickness="1" BorderBrush="{StaticResource CardStrokeColorDefaultBrush}" />
          <Button
            v-for="link in socialLinks.filter((item) => item.url)"
            :key="link.key"
            Style="{StaticResource SubtleButtonStyle}"
            HorizontalAlignment="Stretch"
            HorizontalContentAlignment="Left"
            @click="openLink(link.url)"
          >
            <StackPanel Orientation="Horizontal" Spacing="4">
              <Image :Source="link.icon" Height="20" Width="20" />
              <TextBlock :Text="link.text" />
            </StackPanel>
          </Button>
        </StackPanel>
        <div class="content">
          <StackPanel Spacing="12">
            <TextBlock
              Style="{StaticResource BodyLargeStrongTextBlockStyle}"
              :Text="$t('profile.sections.creations')"
            />
            <div class="works-grid">
              <WorkCard v-for="item in works.items" :key="item.id" :work="item" />
            </div>
          </StackPanel>
        </div>
      </article>
    </main>
  </ScrollViewer>
</template>

<style scoped>
.profile-scroll {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.profile-page {
  container-type: inline-size;
  box-sizing: border-box;
  width: 100%;
  min-height: 100%;
  padding: 24px;
}

.profile {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 24px;
}

.sidebar-column {
  grid-column: span 4;
  width: 100%;
  min-width: 0;
}

.avatar-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
  align-self: stretch;
  aspect-ratio: 1;
  flex: none;
}

.avatar-status {
  position: absolute;
  right: 8%;
  bottom: 8%;
  box-sizing: border-box;
  width: 12%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 3px solid var(--SolidBackgroundFillColorBaseBrush, var(--layer-fill-color-default, #fff));
  background: #9e9e9e;
  /* 别挡住头像的鼠标事件 */
  pointer-events: none;
}

.avatar-status.is-online {
  background: var(--SystemFillColorSuccessBrush);
}

.content {
  grid-column: span 8;
  min-width: 0;
}

.works-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 12px;
}

@container (max-width: 720px) {
  .profile {
    grid-template-columns: minmax(0, 1fr);
  }

  .sidebar-column,
  .content {
    grid-column: 1;
  }
}
</style>
