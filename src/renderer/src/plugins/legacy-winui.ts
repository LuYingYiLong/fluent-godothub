import type { App, Component } from 'vue'
import WinUIOnWeb, { type WinUIOnWebOptions } from 'winuionweb'

export default {
  install(app: App, options: WinUIOnWebOptions = {}): void {
    // 全局 Button 会被 resolveDynamicComponent('button') 命中，干扰 ElButton 的原生按钮
    const legacyApp = new Proxy(app, {
      get(target, key, receiver) {
        if (key !== 'component') return Reflect.get(target, key, receiver)

        return ((name: string, definition?: Component) => {
          const registeredName = name === 'Button' ? 'WinButton' : name

          if (definition === undefined) return target.component(registeredName)

          target.component(registeredName, definition)
          return receiver
        }) as App['component']
      }
    })

    WinUIOnWeb.install(legacyApp, options)
  }
}
