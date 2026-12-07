import { createApp, type App, type Component } from 'vue'
import { registerWinUIComponents } from 'winuionweb'

let legacyRegistry: App | undefined

// 仅在未挂载的独立注册表中查找旧组件，避免污染应用的全局 Button、Span 等名称
export function getLegacyWinUIComponents(names: readonly string[]): Record<string, Component> {
  if (!legacyRegistry) {
    legacyRegistry = createApp({})
    registerWinUIComponents(legacyRegistry)
  }

  const registry = legacyRegistry
  return Object.fromEntries(
    names.map((name) => {
      const component = registry.component(name)
      if (!component) throw new Error(`Unknown legacy WinUI component: ${name}`)
      return [name, component]
    })
  )
}
