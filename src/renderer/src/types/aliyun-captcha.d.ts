export {}

declare global {
  interface AliyunCaptchaInstance {
    show(): void
  }

  interface AliyunCaptchaInitOptions {
    SceneId: string
    mode: 'popup'
    element: string
    button: string
    success: (captchaVerifyParam: string) => void | Promise<void>
    fail?: (result: unknown) => void
    getInstance: (instance: AliyunCaptchaInstance) => void
    slideStyle?: { width: number; height: number }
    language?: string
    onError?: (errorInfo: { code?: string; msg?: string }) => void
    onClose?: (reason: string) => void
  }

  interface Window {
    AliyunCaptchaConfig?: { region: 'cn'; prefix: string }
    initAliyunCaptcha?: (options: AliyunCaptchaInitOptions) => void
  }
}
