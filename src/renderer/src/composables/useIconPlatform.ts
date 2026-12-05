import { readonly, ref } from 'vue'
import type { Ref } from 'vue'

const preferFluentIcons = ref<boolean>(false)
let platformRequest: Promise<void> | null = null

export function useIconPlatform(): { preferFluentIcons: Readonly<Ref<boolean>> } {
  if (
    platformRequest === null &&
    typeof window !== 'undefined' &&
    typeof window.api?.getPlatformInfo === 'function'
  ) {
    // 页面内所有图标共享一次平台查询，查询失败时继续使用 Lucide
    platformRequest = window.api
      .getPlatformInfo()
      .then((info) => {
        preferFluentIcons.value = info.preferFluentIcons
      })
      .catch(() => {
        preferFluentIcons.value = false
      })
  }

  return { preferFluentIcons: readonly(preferFluentIcons) }
}
