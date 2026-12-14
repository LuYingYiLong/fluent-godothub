<script setup lang="ts">
import type { GodotHubUserRecord, PublicUserResponse, WorkCardData } from '@renderer/types/godothub'
import { getPublicUser, getAuthorWorks, getUserWorks } from '@renderer/api/profiles'
import { getAuthStatus, refreshUserRecord } from '@renderer/api/auth'
import { getMyMedals } from '@renderer/api/medals'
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
import VueQrcode from 'vue-qrcode'
import log from 'electron-log/renderer'
import WorkCard from '@renderer/components/WorkCard.vue'
import CreatorTipDialog from '@renderer/components/CreatorTipDialog.vue'
import LeaderboardDialog from '@renderer/components/LeaderboardDialog.vue'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import type { LeaderboardKind } from '@shared/godothub/leaderboards'
import {
  CalendarCheckIcon,
  Clock3Icon,
  CoinsIcon,
  FlameIcon,
  HandHeartIcon,
  MedalIcon,
  PencilIcon,
  QrCodeIcon
} from 'lucide-vue-next'
import { BilibiliIcon, DiscordIcon, SteamIcon } from 'vue3-simple-icons'
import {
  ElAlert,
  ElAvatar,
  ElButton,
  ElCol,
  ElDivider,
  ElImage,
  ElPopover,
  ElRow,
  ElScrollbar,
  ElSkeleton,
  ElText,
  ElTooltip
} from 'element-plus'
import router from '@renderer/router'

const route = useRoute()
const userIdentifier = computed(() => String(route.params.userIdentifier ?? ''))
const { t, locale } = useI18n()
const { godothubLocale } = useAppSettings()

type ProfileUser = PublicUserResponse & Partial<GodotHubUserRecord>

const user = ref<ProfileUser | null>(null)
const isMyself = ref<boolean>(false)
const ownDetailsLoading = ref<boolean>(false)
const ownDetailsErrorMessage = ref<string>('')
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const userAvatarUrl = ref<string>('')
const creatorTipDialogVisible = ref(false)
const leaderboardDialogVisible = ref(false)
const leaderboardInitialKind = ref<LeaderboardKind>('streak_current')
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
    const record = await refreshUserRecord()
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
      const response = await getMyMedals()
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
      getAuthStatus()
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
  ].filter((link) => Boolean(link.url?.trim()))
)

function refresh(): void {
  void loadProfile()
}

function openLeaderboard(kind: LeaderboardKind): void {
  leaderboardInitialKind.value = kind
  leaderboardDialogVisible.value = true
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

const handleEditProfile = (): void => {
  if (!isMyself.value) return
  router.push({ name: 'edit-profile' })
}

watch([userIdentifier, godothubLocale], () => void loadProfile(), { immediate: true })

onBeforeUnmount(() => {
  latestProfileRequestId += 1
  latestWorksRequestId += 1
  latestMedalsRequestId += 1
})
</script>

<template>
  <div v-loading="loading" class="profile-root">
    <ElScrollbar mask="top">
      <main class="profile-page">
        <ElAlert
          v-if="errorMessage"
          :title="t(errorMessage)"
          type="error"
          :closable="false"
          show-icon
        >
          <ElButton :loading="loading" @click="refresh">{{
            t('profile.actions.refresh')
          }}</ElButton>
        </ElAlert>
        <ElRow v-else-if="user" tag="article" :gutter="24" align="top" class="profile">
          <ElCol tag="aside" :xs="24" :sm="8">
            <ElRow class="profile-sidebar">
              <ElCol :span="24">
                <div ref="avatarWrap" class="profile__avatar-wrap">
                  <ElAvatar
                    :size="avatarSize"
                    :src="userAvatarUrl"
                    :alt="user.name"
                    class="profile__profile-avatar"
                  >
                    {{ user.name.slice(0, 1) }}
                  </ElAvatar>
                  <span
                    class="profile__avatar-status"
                    :class="
                      user.online_status === 'online' || isMyself ? 'is-online' : 'is-offline'
                    "
                    role="img"
                    :aria-label="
                      t(
                        user.online_status === 'online' || isMyself
                          ? 'profile.sections.online'
                          : 'profile.sections.offline'
                      )
                    "
                    :title="
                      t(
                        user.online_status === 'online' || isMyself
                          ? 'profile.sections.online'
                          : 'profile.sections.offline'
                      )
                    "
                  />
                </div>
              </ElCol>
              <ElCol :span="24">
                <h1 class="profile-name">{{ user.name }}</h1>
              </ElCol>
              <ElCol :span="24">
                <ElText size="large" class="selectable">{{ user.number_id }}</ElText>
              </ElCol>
              <ElCol v-if="user.bio" :span="24">
                <ElText :line-clamp="4" class="selectable">{{ user.bio }}</ElText>
              </ElCol>
              <ElCol v-if="ownDetailsErrorMessage" :span="24">
                <ElAlert
                  :title="t(ownDetailsErrorMessage)"
                  type="warning"
                  :closable="false"
                  show-icon
                >
                  <ElButton :loading="ownDetailsLoading" @click="loadOwnProfileDetails">
                    {{ t('profile.actions.refresh') }}
                  </ElButton>
                </ElAlert>
              </ElCol>
              <ElCol :span="24">
                <ElButton
                  v-if="isMyself"
                  :icon="PencilIcon"
                  class="profile-action"
                  @click="handleEditProfile"
                >
                  {{ t('profile.actions.editProfile') }}
                </ElButton>
                <ElButton
                  v-else
                  :icon="HandHeartIcon"
                  class="profile-action"
                  @click="creatorTipDialogVisible = true"
                >
                  {{ t('profile.actions.support') }}
                </ElButton>
              </ElCol>
              <ElCol :span="24">
                <ElPopover trigger="click" :width="210">
                  <template #reference>
                    <ElButton :icon="QrCodeIcon" class="profile-action">
                      {{ t('profile.actions.qrcode') }}
                    </ElButton>
                  </template>
                  <VueQrcode
                    :value="profileUrl"
                    :width="180"
                    error-correction-level="M"
                    type="image/png"
                    :color="{ dark: '#000000ff', light: '#ffffffff' }"
                  />
                  <ElRow justify="center">
                    <ElText class="selectable">{{ user.number_id }}</ElText>
                  </ElRow>
                </ElPopover>
              </ElCol>
              <!--其它信息-->
              <ElCol :span="24">
                <ElDivider />
                <ElRow :gutter="8" class="profile-stats">
                  <ElCol :span="12">
                    <ElTooltip placement="right" :content="t('profile.sections.streakDays')">
                      <ElButton
                        text
                        class="profile-stat"
                        :aria-label="`${t('profile.sections.streakDays')}: ${user.streak_days}`"
                        @click="openLeaderboard('streak_current')"
                      >
                        <FlameIcon :size="20" aria-hidden="true" />
                        <span>{{ user.streak_days }}</span>
                      </ElButton>
                    </ElTooltip>
                  </ElCol>
                  <ElCol :span="12">
                    <ElTooltip placement="right" :content="t('profile.sections.totalCheckIns')">
                      <ElButton
                        text
                        class="profile-stat"
                        :aria-label="`${t('profile.sections.totalCheckIns')}: ${user.total_check_in_days}`"
                        @click="openLeaderboard('check_in_total')"
                      >
                        <CalendarCheckIcon :size="20" aria-hidden="true" />
                        <span>{{ user.total_check_in_days }}</span>
                      </ElButton>
                    </ElTooltip>
                  </ElCol>
                  <ElCol :span="12">
                    <ElTooltip placement="right" :content="t('profile.sections.maxHeldCoins')">
                      <ElButton
                        text
                        class="profile-stat"
                        :aria-label="`${t('profile.sections.maxHeldCoins')}: ${user.max_held_coins}`"
                        @click="openLeaderboard('coins_max_held')"
                      >
                        <CoinsIcon :size="20" aria-hidden="true" />
                        <span>{{ user.max_held_coins }}</span>
                      </ElButton>
                    </ElTooltip>
                  </ElCol>
                  <ElCol :span="12">
                    <ElTooltip
                      placement="right"
                      :content="t('profile.sections.totalOnlineSeconds')"
                    >
                      <ElButton
                        text
                        class="profile-stat"
                        :aria-label="`${t('profile.sections.totalOnlineSeconds')}: ${onlineDurationText}`"
                        @click="openLeaderboard('online_all')"
                      >
                        <Clock3Icon :size="20" aria-hidden="true" />
                        <span>{{ onlineDurationText }}</span>
                      </ElButton>
                    </ElTooltip>
                  </ElCol>
                </ElRow>
              </ElCol>
              <!--社交链接-->
              <ElCol v-if="socialLinks.length > 0" :span="24">
                <ElDivider />
                <ElRow class="profile-section">
                  <ElCol :span="24">
                    <ElText tag="b">{{ t('profile.sections.socialLinks') }}</ElText>
                  </ElCol>
                  <ElCol v-for="link in socialLinks" :key="link.key" :span="24">
                    <ElButton text class="social-link" @click="openLink(link.url)">
                      <template #icon>
                        <component
                          :is="link.icon"
                          color="currentColor"
                          aria-hidden="true"
                          :size="16"
                        />
                      </template>
                      {{ link.text }}
                    </ElButton>
                  </ElCol>
                </ElRow>
              </ElCol>
              <!--勋章-->
              <ElCol :span="24">
                <ElDivider />
                <ElRow tag="section" class="profile-section">
                  <ElCol :span="24">
                    <ElText tag="b">{{ t('profile.sections.medals') }}</ElText>
                  </ElCol>
                  <ElCol v-if="medalsLoading && medals.length === 0" :span="24">
                    <ElSkeleton :rows="2" animated />
                  </ElCol>
                  <ElCol v-if="medalsErrorMessage" :span="24">
                    <ElAlert
                      :title="t(medalsErrorMessage)"
                      type="error"
                      :closable="false"
                      show-icon
                    >
                      <ElButton :loading="medalsLoading" @click="loadMedals">
                        {{ t('profile.actions.refresh') }}
                      </ElButton>
                    </ElAlert>
                  </ElCol>
                  <ElCol
                    v-if="!medalsLoading && !medalsErrorMessage && medals.length === 0"
                    :span="24"
                  >
                    <ElText type="info">{{ t('profile.message.noMedals') }}</ElText>
                  </ElCol>
                  <ElCol v-if="medals.length > 0" :span="24">
                    <ElRow :gutter="8" class="medals-list">
                      <ElCol v-for="item in medals" :key="item.medal.id" :span="8">
                        <ElPopover trigger="click" :width="280" :title="item.medal.name">
                          <template #reference>
                            <ElButton
                              circle
                              text
                              class="medal-trigger"
                              :aria-label="item.medal.name"
                            >
                              <ElImage
                                v-if="item.medal.icon"
                                class="medal-icon"
                                :src="
                                  getGodothubMedalImageUrl(
                                    item.medal.collectionId,
                                    item.medal.id,
                                    item.medal.icon
                                  )
                                "
                                :alt="item.medal.name"
                                fit="contain"
                                draggable="false"
                              >
                                <template #error>
                                  <MedalIcon :size="32" aria-hidden="true" />
                                </template>
                              </ElImage>
                              <MedalIcon v-else :size="32" aria-hidden="true" />
                            </ElButton>
                          </template>
                          <ElRow class="medal-details">
                            <ElCol :span="24">
                              <ElText class="selectable">{{ item.medal.description }}</ElText>
                            </ElCol>
                            <ElCol v-if="item.medal.acquisition_method" :span="24">
                              <ElText class="selectable">
                                {{
                                  t('profile.medals.acquisitionMethod', {
                                    method: item.medal.acquisition_method
                                  })
                                }}
                              </ElText>
                            </ElCol>
                            <ElCol v-if="item.acquiredAt" :span="24">
                              <ElText type="info" class="selectable">
                                {{
                                  t('profile.medals.acquiredAt', {
                                    date: formatLocalizedDate(item.acquiredAt, locale)
                                  })
                                }}
                              </ElText>
                            </ElCol>
                          </ElRow>
                        </ElPopover>
                      </ElCol>
                    </ElRow>
                  </ElCol>
                </ElRow>
              </ElCol>
            </ElRow>
          </ElCol>
          <!--作品列表-->
          <ElCol tag="section" :xs="24" :sm="16">
            <ElRow class="profile-section">
              <ElCol :span="24">
                <ElText tag="b" size="large">{{ t('profile.sections.creations') }}</ElText>
              </ElCol>
              <ElCol v-if="worksLoading && works.length === 0" :span="24">
                <ElSkeleton :rows="4" animated />
              </ElCol>
              <ElCol v-if="worksErrorMessage" :span="24">
                <ElAlert :title="t(worksErrorMessage)" type="error" :closable="false" show-icon>
                  <ElButton :loading="worksLoading" @click="loadWorks(works.length > 0)">
                    {{ t('profile.actions.refresh') }}
                  </ElButton>
                </ElAlert>
              </ElCol>
              <ElCol v-if="!worksLoading && !worksErrorMessage && works.length === 0" :span="24">
                <ElText type="info">{{ t('profile.message.noWorks') }}</ElText>
              </ElCol>
              <ElCol v-if="works.length > 0" :span="24">
                <ElRow :gutter="12" class="works-list">
                  <ElCol
                    v-for="item in works"
                    :key="item.id"
                    :xs="24"
                    :sm="24"
                    :md="12"
                    :lg="12"
                    :xl="8"
                    class="work-column"
                  >
                    <WorkCard :work="item" :show-actions="isMyself" />
                  </ElCol>
                </ElRow>
              </ElCol>
              <ElCol v-if="hasMoreWorks && !worksErrorMessage" :span="24">
                <ElButton :loading="worksLoading" @click="loadWorks(true)">
                  {{ t('profile.actions.loadMore') }}
                </ElButton>
              </ElCol>
            </ElRow>
          </ElCol>
        </ElRow>
      </main>
    </ElScrollbar>
    <CreatorTipDialog
      v-if="user && !isMyself"
      v-model="creatorTipDialogVisible"
      target-type="profile"
      :target-id="user.id"
      :target-name="user.name"
    />
    <LeaderboardDialog v-model="leaderboardDialogVisible" :initial-kind="leaderboardInitialKind" />
  </div>
</template>

<style scoped>
.profile-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.profile-page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100%;
  padding: 24px;
}

.profile {
  row-gap: 24px;
}

.profile-sidebar,
.profile-stats,
.profile-section,
.medals-list,
.medal-details {
  row-gap: 8px;
}

.profile :deep(.el-col) {
  min-width: 0;
}

.profile__profile-avatar {
  display: flex;
}

.profile__avatar-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
  aspect-ratio: 1;
}

.profile__avatar-status {
  position: absolute;
  right: 8%;
  bottom: 8%;
  box-sizing: border-box;
  width: 12%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 3px solid var(--el-bg-color-page);
  background: var(--ds-system-solid-neutral-color);
  pointer-events: none;
}

.profile__avatar-status.is-online {
  background: var(--ds-system-success-color);
}

.profile-name {
  margin: 0;
  overflow-wrap: anywhere;
  user-select: text;
}

.selectable {
  user-select: text;
  overflow-wrap: anywhere;
}

.profile-action,
.social-link {
  width: 100%;
}

.profile-action :deep(span) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.social-link {
  padding-left: 8px !important;
  justify-content: flex-start;
}

.profile-stat {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: flex-start;
  padding-left: 8px !important;
  gap: 4px;
  padding: 0;
  overflow-wrap: anywhere;
}

.profile-stat :deep(> span) {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
}

.profile-stat :deep(svg) {
  flex-shrink: 0;
}

.medal-trigger {
  width: 100%;
  height: auto;
  aspect-ratio: 1;
  padding: 4px;
}

.medal-trigger :deep(> span) {
  width: 100%;
  height: 100%;
  justify-content: center;
}

.medal-icon {
  width: 100%;
  height: 100%;
}

.medal-icon :deep(.el-image__error) {
  background: transparent;
}

.works-list {
  row-gap: 12px;
}

.work-column {
  display: flex;
}

.work-column > .work-card {
  flex: 1;
}

@media (max-width: 767px) {
  .profile__avatar-wrap {
    width: 128px;
    height: 128px;
    margin-inline: auto;
    aspect-ratio: auto;
  }

  .profile__avatar-status {
    right: 4px;
    bottom: 4px;
    width: 20px;
  }
}
</style>
