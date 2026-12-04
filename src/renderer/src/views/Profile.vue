<script setup lang="ts">
import { GodotHubUserRecord } from '@renderer/types/godothub'
import { getGodothubAuthorImageUrl } from '@renderer/utils/utils'
import { computed, onMounted, ref } from 'vue'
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

const route = useRoute()
const userIdentifier = computed(() => route.params.userIdentifier ?? '')
const user = ref<GodotHubUserRecord>()
const isMyself = ref<boolean>(true)
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const userAvatarUrl = ref<string>('')

async function getUserRecord(): Promise<void> {
  try {
    user.value = await window.api.auth.refreshUserRecord()
    userAvatarUrl.value = getGodothubAuthorImageUrl(user.value.id, user.value.avatar)
    isMyself.value = String(user.value.number_id) === userIdentifier.value
  } catch {
    errorMessage.value = ''
  } finally {
    loading.value = false
  }
}

const socialLinks = computed(() => [
  { key: 'bilibili', icon: bilibiliIcon, text: 'bilibili', url: user.value?.bilibili_url },
  { key: 'steam', icon: steamIcon, text: 'Steam', url: user.value?.steam_url },
  { key: 'discord', icon: discordIcon, text: 'Discord', url: user.value?.discord_url }
])

function openLink(url: string | null | undefined): void {
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

onMounted(getUserRecord)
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
    isOpen="True"
    Severity="Error"
    IsClosable="False"
  />
  <ScrollViewer
    v-if="user"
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
          <PersonPicture Width="256" Height="256" :ProfilePicture="userAvatarUrl" />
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
          <Button Style="{StaticResource AccentButtonStyle}" HorizontalAlignment="Stretch">
            <StackPanel Orientation="Horizontal" Spacing="4">
              <FontIcon Glyph="&#xE70F;" />
              <TextBlock :Text="$t('profile.actions.editProfile')" />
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
        <div class="content"></div>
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

.content {
  grid-column: span 8;
  min-width: 0;
}
</style>
