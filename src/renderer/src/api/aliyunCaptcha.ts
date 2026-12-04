const sdkUrl = 'https://o.alicdn.com/captcha-frontend/aliyunCaptcha/AliyunCaptcha.js'
const sdkScriptId = 'godothub-aliyun-captcha-sdk'

// 这些公开前端配置来自 HAR 中 GodotHub 当前使用的阿里云验证码实例
const captchaConfig = {
  region: 'cn',
  prefix: 'uxfj9c',
  sceneId: 'px9dufer'
} as const

let sdkLoadPromise: Promise<void> | null = null

export function loadAliyunCaptchaSdk(): Promise<void> {
  if (window.initAliyunCaptcha) return Promise.resolve()
  if (sdkLoadPromise) return sdkLoadPromise

  window.AliyunCaptchaConfig = {
    region: captchaConfig.region,
    prefix: captchaConfig.prefix
  }

  sdkLoadPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.id = sdkScriptId
    script.type = 'text/javascript'
    script.src = sdkUrl
    script.async = true
    script.onload = () => {
      if (window.initAliyunCaptcha) {
        resolve()
      } else {
        script.remove()
        sdkLoadPromise = null
        reject(new Error('Aliyun CAPTCHA SDK did not initialize'))
      }
    }
    script.onerror = () => {
      script.remove()
      sdkLoadPromise = null
      reject(new Error('Aliyun CAPTCHA SDK failed to load'))
    }

    document.head.appendChild(script)
  })

  return sdkLoadPromise
}

export function initializePhoneLoginCaptcha(
  callbacks: Pick<AliyunCaptchaInitOptions, 'success' | 'fail' | 'onError' | 'onClose'>
): void {
  if (!window.initAliyunCaptcha) {
    throw new Error('Aliyun CAPTCHA SDK is not loaded')
  }

  window.initAliyunCaptcha({
    SceneId: captchaConfig.sceneId,
    mode: 'popup',
    element: '#godothub-captcha-element',
    button: '#godothub-captcha-trigger',
    success: callbacks.success,
    fail: callbacks.fail,
    getInstance: (instance) => instance.show(),
    slideStyle: { width: 360, height: 40 },
    language: 'cn',
    onError: callbacks.onError,
    onClose: callbacks.onClose
  })
}
