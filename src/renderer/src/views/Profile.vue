<script setup lang="ts">
import type { PublicUserResponse, WorkCardData } from '@renderer/types/godothub'
import { getPublicUser, getAuthorWorks, getUserWorks } from '@renderer/api/godothub'
import { useI18n } from 'vue-i18n'
import { getGodothubAuthorImageUrl } from '@renderer/utils/utils'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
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
const userIdentifier = computed(() => String(route.params.userIdentifier ?? ''))
const { locale } = useI18n()
const godothubLocale = computed(() => locale.value.split('-')[0].toLowerCase())
const user = ref<PublicUserResponse | null>(null)
const isMyself = ref<boolean>(false)
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const userAvatarUrl = ref<string>('')
const works = ref<WorkCardData[]>([])
const worksLoading = ref<boolean>(false)
const worksErrorMessage = ref<string>('')
const hasMoreWorks = ref<boolean>(false)
const profileUrl = computed(() =>
  user.value ? `https://godothub.com/${user.value.number_id}` : ''
)
let worksPage = 0
let worksCursor: string | undefined
let latestProfileRequestId = 0
let latestWorksRequestId = 0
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

async function loadWorks(loadMore = false): Promise<void> {
  const profile = user.value
  if (!profile || worksLoading.value || (loadMore && !hasMoreWorks.value)) return

  const profileRequestId = latestProfileRequestId
  const requestId = ++latestWorksRequestId
  worksLoading.value = true
  worksErrorMessage.value = ''
  const page = loadMore ? worksPage + 1 : 1

  try {
    let items: WorkCardData[]
    let hasMore: boolean
    let nextCursor: string | undefined
    if (isMyself.value) {
      const response = await getUserWorks({ page, perPage: 100, sort: '-id' })
      items = response.items
      hasMore = response.page < response.totalPages
    } else {
      const response = await getAuthorWorks({
        authorNumberId: profile.number_id,
        locale: godothubLocale.value,
        limit: 100,
        cursor: loadMore ? worksCursor : undefined
      })
      items = response.items
      nextCursor = response.nextCursor || undefined
      hasMore = response.hasMore && Boolean(nextCursor)
    }
    if (profileRequestId !== latestProfileRequestId || requestId !== latestWorksRequestId) return

    const combined = loadMore ? [...works.value, ...items] : items
    works.value = [...new Map(combined.map((item) => [item.id, item])).values()]
    worksPage = page
    worksCursor = nextCursor
    hasMoreWorks.value = hasMore
  } catch (error) {
    if (profileRequestId !== latestProfileRequestId || requestId !== latestWorksRequestId) return
    worksErrorMessage.value = 'profile.message.failedToLoadWorks'
    log.error('Failed to load profile works', error)
  } finally {
    if (profileRequestId === latestProfileRequestId && requestId === latestWorksRequestId) {
      worksLoading.value = false
    }
  }
}

async function loadProfile(): Promise<void> {
  const requestId = ++latestProfileRequestId
  latestWorksRequestId += 1
  loading.value = true
  errorMessage.value = ''
  user.value = null
  userAvatarUrl.value = ''
  isMyself.value = false
  works.value = []
  worksPage = 0
  worksCursor = undefined
  hasMoreWorks.value = false
  worksLoading.value = false
  worksErrorMessage.value = ''

  try {
    const [profile, authStatus] = await Promise.all([
      getPublicUser(userIdentifier.value),
      window.api.auth.getStatus()
    ])
    if (requestId !== latestProfileRequestId) return

    user.value = profile
    userAvatarUrl.value = profile.avatar
      ? getGodothubAuthorImageUrl(profile.id, profile.avatar)
      : ''
    isMyself.value = authStatus.user?.id === profile.id
    void loadWorks()
  } catch (error) {
    if (requestId !== latestProfileRequestId) return
    errorMessage.value = 'profile.message.failedToLoadProfile'
    log.error('Failed to load profile', error)
  } finally {
    if (requestId === latestProfileRequestId) loading.value = false
  }
}

const socialLinks = computed(() =>
  [
    { key: 'bilibili', icon: bilibiliIcon, text: 'bilibili', url: user.value?.bilibili_url },
    { key: 'steam', icon: steamIcon, text: 'Steam', url: user.value?.steam_url },
    { key: 'discord', icon: discordIcon, text: 'Discord', url: user.value?.discord_url }
  ].filter((link) => link.url?.trim() !== '')
)

function refresh(): void {
  void loadProfile()
}

function openLink(url: string | null | undefined): void {
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

watch([userIdentifier, godothubLocale], () => void loadProfile(), { immediate: true })

onBeforeUnmount(() => {
  latestProfileRequestId += 1
  latestWorksRequestId += 1
})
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
    style="padding: 36px"
  >
    <InfoBar.ActionButton>
      <Button :Content="$t('profile.actions.refresh')" :IsEnabled="!loading" @click="refresh" />
    </InfoBar.ActionButton>
  </InfoBar>
  <ScrollViewer
    v-else-if="user"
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
            <span
              class="avatar-status"
              :class="user.online_status === 'online' ? 'is-online' : 'is-offline'"
              :title="user.online_status"
            />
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
                <StackPanel Spacing="12">
                  <VueQrcode
                    :value="profileUrl"
                    :width="180"
                    error-correction-level="M"
                    type="image/png"
                    :color="{ dark: '#000000ff', light: '#ffffffff' }"
                  />
                  <TextBlock
                    :Text="user.number_id"
                    HorizontalAlignment="Center"
                    IsTextSelectionEnabled="True"
                  />
                </StackPanel>
              </Flyout>
            </Button.Flyout>
          </Button>
          <StackPanel v-if="user.country" Orientation="Horizontal" Spacing="4">
            <FontIcon Glyph="&#xECAF;" />
            <TextBlock :Text="user.country" />
          </StackPanel>
          <Border
            v-if="socialLinks.length > 0"
            BorderThickness="1"
            BorderBrush="{StaticResource CardStrokeColorDefaultBrush}"
          />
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
            <ProgressRing v-if="worksLoading" />
            <InfoBar
              v-if="worksErrorMessage"
              :IsOpen="true"
              Severity="Error"
              :Title="$t(worksErrorMessage)"
              :IsClosable="false"
            >
              <InfoBar.ActionButton>
                <Button
                  :IsEnabled="!worksLoading"
                  :Content="$t('profile.actions.refresh')"
                  @click="loadWorks(works.length > 0)"
                />
              </InfoBar.ActionButton>
            </InfoBar>
            <TextBlock
              v-if="!worksLoading && !worksErrorMessage && works.length === 0"
              :Text="$t('profile.message.noWorks')"
            />
            <div v-if="works.length > 0" class="works-grid">
              <WorkCard v-for="item in works" :key="item.id" :work="item" />
            </div>
            <Button
              v-if="hasMoreWorks && !worksErrorMessage"
              :IsEnabled="!worksLoading"
              :Content="$t('profile.actions.loadMore')"
              @click="loadWorks(true)"
            />
          </StackPanel>
        </div>
      </article>
    </main>
  </ScrollViewer>
</template>

<style scoped>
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
