<script setup lang="ts">
import { ref } from 'vue'
import { NavigationView, TitleBar } from 'winuionweb'
import Center from './components/Center.vue'

const isNavigationPaneOpen = ref<boolean>(true)
const navigationMenuItems = [{ Icon: 'Game', Content: '游戏', Tag: 'games' }]

function toggleNavigationPane(): void {
  isNavigationPaneOpen.value = !isNavigationPaneOpen.value
}
</script>

<template>
  <TitleBar
    PreferredHeightOption="Tall"
    Title="GodotHub"
    IsBackButtonVisible="True"
    IsPaneToggleButtonVisible="True"
    IsCaptionButtonsVisible="False"
    CaptionButtonsFramework="Electron"
    CaptionButtonRequested="TitleBar_CaptionButtonRequested"
    style="min-height: 40px"
    @pane-toggle-requested="toggleNavigationPane"
  />
  <NavigationView
    v-model:IsPaneOpen="isNavigationPaneOpen"
    :MenuItems="navigationMenuItems"
    IsPaneToggleButtonVisible="False"
    style="flex: 1; min-height: 0"
  >
    <Center />
  </NavigationView>
</template>
