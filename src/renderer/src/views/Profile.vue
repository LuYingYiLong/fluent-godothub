<script setup lang="ts">
import type { GodotHubUserRecord, PublicUserResponse, WorkCardData } from '@renderer/types/godothub'
import { getPublicUser, getAuthorWorks, getUserWorks } from '@renderer/api/godothub'
import type { ProfileMedal } from '@renderer/types/medals'
import { useI18n } from 'vue-i18n'
import {
  getGodothubAuthorImageUrl,
  getGodothubMedalImageUrl,
  formatLocalizedDate,
  getOnlineDurationParts
} from '@renderer/utils/utils'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  Border,
  Button,
  Flyout,
  InfoBar,
  PersonPicture,
  ProgressRing,
  ScrollViewer,
  StackPanel,
  TextBlock
} from 'winuionweb'
import VueQrcode from 'vue-qrcode'
import log from 'electron-log/renderer'
import WorkCard from '@renderer/components/WorkCard.vue'
import {
  CalendarCheck,
  Clock3,
  Coins,
  Flame,
  HandHeart,
  MapPin,
  Pencil,
  QrCode
} from 'lucide-vue-next'
import { BilibiliIcon, DiscordIcon, SteamIcon } from 'vue3-simple-icons'
import AppIcon from '@renderer/components/AppIcon.vue'

const route = useRoute()
const userIdentifier = computed(() => String(route.params.userIdentifier ?? ''))
const { locale } = useI18n()
const godothubLocale = computed(() => locale.value.split('-')[0].toLowerCase())
const { t } = useI18n()

type ProfileUser = PublicUserResponse & Partial<GodotHubUserRecord>

const user = ref<ProfileUser | null>(null)
const isMyself = ref<boolean>(false)
const ownDetailsLoading = ref<boolean>(false)
const ownDetailsErrorMessage = ref<string>('')
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const userAvatarUrl = ref<string>('')
const works = ref<WorkCardData[]>([])
const worksLoading = ref<boolean>(false)
const worksErrorMessage = ref<string>('')
const hasMoreWorks = ref<boolean>(false)
const medals = ref<ProfileMedal[]>([])
const medalsLoading = ref<boolean>(false)
const medalsErrorMessage = ref<string>('')
const profileUrl = computed(() =>
  user.value ? `https://godothub.com/${user.value.number_id}` : ''
)
let worksPage = 0
let worksCursor: string | undefined
let latestProfileRequestId = 0
let latestWorksRequestId = 0
let latestMedalsRequestId = 0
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

async function loadOwnProfileDetails(): Promise<void> {
  const profile = user.value
  if (!profile || !isMyself.value || ownDetailsLoading.value) return

  const requestId = latestProfileRequestId
  ownDetailsLoading.value = true
  ownDetailsErrorMessage.value = ''
  try {
    const record = await window.api.auth.refreshUserRecord()
    if (requestId !== latestProfileRequestId || user.value?.id !== profile.id) return
    if (record.id !== profile.id) throw new Error('The authenticated user has changed')

    // 登录资料补充 country 等字段，公开接口独有的状态仍保留
    user.value = {
      ...user.value,
      ...record,
      online_status: user.value.online_status,
      badges: user.value.badges,
      account_status: user.value.account_status
    }
    userAvatarUrl.value = record.avatar ? getGodothubAuthorImageUrl(record.id, record.avatar) : ''
  } catch (error) {
    if (requestId !== latestProfileRequestId) return
    ownDetailsErrorMessage.value = 'profile.message.fullProfileLoadFailed'
    log.warn('Failed to load full account profile', error)
  } finally {
    if (requestId === latestProfileRequestId) ownDetailsLoading.value = false
  }
}

async function loadMedals(): Promise<void> {
  const profile = user.value
  if (!profile || medalsLoading.value) return

  const profileRequestId = latestProfileRequestId
  const requestId = ++latestMedalsRequestId
  medalsLoading.value = true
  medalsErrorMessage.value = ''
  if (medals.value.length === 0) {
    medals.value = profile.badges.map((medal) => ({ medal }))
  }
  try {
    let result: ProfileMedal[]
    if (isMyself.value) {
      const response = await window.api.medals.getMyMedals()
      if (response.ownerId !== profile.id) throw new Error('The authenticated user has changed')
      result = response.items
    } else {
      // 公开资料的 badges 已含勋章详情，created 不是用户获得时间
      result = profile.badges.map((medal) => ({ medal }))
    }
    if (profileRequestId !== latestProfileRequestId || requestId !== latestMedalsRequestId) return
    medals.value = result
  } catch (error) {
    if (profileRequestId !== latestProfileRequestId || requestId !== latestMedalsRequestId) return
    medalsErrorMessage.value = 'profile.message.failedToLoadMedals'
    log.error('Failed to load profile medals', error)
  } finally {
    if (profileRequestId === latestProfileRequestId && requestId === latestMedalsRequestId) {
      medalsLoading.value = false
    }
  }
}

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
  latestMedalsRequestId += 1
  medals.value = []
  medalsLoading.value = false
  medalsErrorMessage.value = ''
  loading.value = true
  errorMessage.value = ''
  user.value = null
  ownDetailsLoading.value = false
  ownDetailsErrorMessage.value = ''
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
    if (isMyself.value) void loadOwnProfileDetails()
    void loadWorks()
    void loadMedals()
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
    { key: 'bilibili', icon: BilibiliIcon, text: 'bilibili', url: user.value?.bilibili_url },
    { key: 'steam', icon: SteamIcon, text: 'Steam', url: user.value?.steam_url },
    { key: 'discord', icon: DiscordIcon, text: 'Discord', url: user.value?.discord_url }
  ].filter((link) => link.url?.trim() !== '')
)

function refresh(): void {
  void loadProfile()
}

const onlineDurationText = computed(() => {
  const seconds = user.value?.total_online_seconds ?? 0
  const { days, hours } = getOnlineDurationParts(seconds)

  if (days === 0 && hours === 0) {
    return t(seconds > 0 ? 'duration.lessThanHour' : 'duration.zero')
  }

  const daysText =
    days > 0
      ? t(
          'duration.days',
          {
            count: String(days).padStart(2, '0')
          },
          days
        )
      : ''
  const hoursText =
    hours > 0
      ? t(
          'duration.hours',
          {
            count: String(hours).padStart(2, '0')
          },
          hours
        )
      : ''

  if (days === 0) return hoursText
  if (hours === 0) return daysText
  return t('duration.format', { days: daysText, hours: hoursText })
})

function openLink(url: string | null | undefined): void {
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

watch([userIdentifier, godothubLocale], () => void loadProfile(), { immediate: true })

onBeforeUnmount(() => {
  latestProfileRequestId += 1
  latestWorksRequestId += 1
  latestMedalsRequestId += 1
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
              :class="user.online_status === 'online' || isMyself ? 'is-online' : 'is-offline'"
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
              v-if="user.bio"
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
              <AppIcon windows="&#xE70F;" :fallback="Pencil" />
              <TextBlock :Text="$t('profile.actions.editProfile')" />
            </StackPanel>
          </Button>
          <Button v-if="!isMyself" HorizontalAlignment="Stretch">
            <StackPanel Orientation="Horizontal" Spacing="4">
              <AppIcon windows="&#xEB51;" :fallback="HandHeart" />
              <TextBlock :Text="$t('profile.actions.support')" />
            </StackPanel>
          </Button>
          <Button HorizontalAlignment="Stretch">
            <StackPanel Orientation="Horizontal" Spacing="4">
              <AppIcon windows="&#xED14;" :fallback="QrCode" />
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
          <InfoBar
            v-if="ownDetailsErrorMessage"
            :IsOpen="true"
            Severity="Warning"
            :Title="$t(ownDetailsErrorMessage)"
            :IsClosable="false"
          >
            <InfoBar.ActionButton>
              <Button
                :IsEnabled="!ownDetailsLoading"
                :Content="$t('profile.actions.refresh')"
                @click="loadOwnProfileDetails()"
              />
            </InfoBar.ActionButton>
          </InfoBar>
          <!--其他信息-->
          <Border BorderThickness="1" BorderBrush="{StaticResource CardStrokeColorDefaultBrush}" />
          <div class="other-info-grid">
            <StackPanel
              Orientation="Horizontal"
              Spacing="4"
              v-bind="{ 'ToolTipService.ToolTip': t('profile.sections.streakDays') }"
            >
              <AppIcon windows="&#xECAD;" :fallback="Flame" />
              <TextBlock :Text="user.streak_days" />
            </StackPanel>
            <StackPanel
              Orientation="Horizontal"
              Spacing="4"
              v-bind="{ 'ToolTipService.ToolTip': t('profile.sections.totalCheckIns') }"
            >
              <AppIcon windows="&#xE787;" :fallback="CalendarCheck" />
              <TextBlock :Text="user.total_check_in_days" />
            </StackPanel>
            <StackPanel
              Orientation="Horizontal"
              Spacing="4"
              v-bind="{ 'ToolTipService.ToolTip': t('profile.sections.maxHeldCoins') }"
            >
              <AppIcon :fallback="Coins" />
              <TextBlock :Text="user.max_held_coins" />
            </StackPanel>
            <StackPanel
              v-if="isMyself && user.country"
              Orientation="Horizontal"
              Spacing="4"
              v-bind="{ 'ToolTipService.ToolTip': t('profile.sections.country') }"
            >
              <AppIcon windows="&#xECAF;" :fallback="MapPin" />
              <TextBlock :Text="user.country" />
            </StackPanel>
            <StackPanel
              v-else-if="!isMyself && user.total_online_seconds"
              Orientation="Horizontal"
              Spacing="4"
              v-bind="{ 'ToolTipService.ToolTip': t('profile.sections.totalOnlineSeconds') }"
            >
              <AppIcon windows="&#xE823;" :fallback="Clock3" />
              <TextBlock :Text="onlineDurationText" />
            </StackPanel>
          </div>
          <!--社交链接-->
          <StackPanel v-if="socialLinks.length > 0" Spacing="8">
            <Border
              BorderThickness="1"
              BorderBrush="{StaticResource CardStrokeColorDefaultBrush}"
            />
            <TextBlock
              :Text="$t('profile.sections.socialLinks')"
              Style="{StaticResource BodyStrongTextBlockStyle}"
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
                <component :is="link.icon" color="currentColor" aria-hidden="true" :size="16" />
                <TextBlock :Text="link.text" />
              </StackPanel>
            </Button>
          </StackPanel>
          <!--勋章-->
          <section v-if="medals.length > 0" class="profile-medals">
            <Border
              BorderThickness="1"
              BorderBrush="{StaticResource CardStrokeColorDefaultBrush}"
            />
            <TextBlock
              :Text="$t('profile.sections.medals')"
              Style="{StaticResource BodyStrongTextBlockStyle}"
            />
            <ProgressRing v-if="medalsLoading" />
            <InfoBar
              v-if="medalsErrorMessage"
              :IsOpen="true"
              Severity="Error"
              :Title="$t(medalsErrorMessage)"
              :IsClosable="false"
            >
              <InfoBar.ActionButton>
                <Button
                  :IsEnabled="!medalsLoading"
                  :Content="$t('profile.actions.refresh')"
                  @click="loadMedals()"
                />
              </InfoBar.ActionButton>
            </InfoBar>
            <TextBlock
              v-if="!medalsLoading && !medalsErrorMessage && medals.length === 0"
              :Text="$t('profile.message.noMedals')"
              Foreground="{ThemeResource TextFillColorSecondaryBrush}"
            />
            <div v-if="medals.length > 0" class="medals-list">
              <Button
                v-for="item in medals"
                :key="item.medal.id"
                Style="{StaticResource SubtleButtonStyle}"
              >
                <StackPanel Orientation="Horizontal" Spacing="8">
                  <img
                    v-if="item.medal.icon"
                    class="medal-icon"
                    :src="
                      getGodothubMedalImageUrl(
                        item.medal.collectionId,
                        item.medal.id,
                        item.medal.icon
                      )
                    "
                    draggable="false"
                  />
                </StackPanel>
                <Button.Flyout>
                  <Flyout>
                    <StackPanel Spacing="8" class="medal-details">
                      <TextBlock
                        :Text="item.medal.name"
                        Style="{StaticResource BodyStrongTextBlockStyle}"
                      />
                      <TextBlock :Text="item.medal.description" TextWrapping="Wrap" />
                      <TextBlock
                        v-if="item.medal.acquisition_method"
                        :Text="
                          $t('profile.medals.acquisitionMethod', {
                            method: item.medal.acquisition_method
                          })
                        "
                        TextWrapping="Wrap"
                      />
                      <TextBlock
                        v-if="item.acquiredAt"
                        :Text="
                          $t('profile.medals.acquiredAt', {
                            date: formatLocalizedDate(item.acquiredAt, locale)
                          })
                        "
                        TextWrapping="Wrap"
                      />
                    </StackPanel>
                  </Flyout>
                </Button.Flyout>
              </Button>
            </div>
          </section>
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
  background: var(--SystemFillColorSuccessBrush, #0f7b0f);
}

.other-info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}

.content {
  grid-column: span 8;
  min-width: 0;
}

.profile-medals {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.medals-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.medal-icon {
  display: block;
  width: 80px;
  height: 80px;
  flex: 0 0 auto;
  object-fit: contain;
}

.medal-details {
  max-width: 280px;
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
