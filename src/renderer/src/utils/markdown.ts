import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js/lib/common'
import gdscript from '@exercism/highlightjs-gdscript'
import { sanitizeMarkdownHtml } from './html'

hljs.registerLanguage('gdscript', gdscript)

const parser = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: false,
  highlight(code, languageInfo) {
    const language = languageInfo.trim().split(/\s+/u, 1)[0].toLowerCase()
    if (!language || !hljs.getLanguage(language)) return ''

    try {
      const highlighted = hljs.highlight(code, { language, ignoreIllegals: true }).value
      return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`
    } catch {
      return ''
    }
  }
})
const defaultBaseUrl = 'https://godothub.com/'

// 表格对齐转换为受限属性，清洗时无需开放任意 style
for (const type of ['th_open', 'td_open']) {
  parser.renderer.rules[type] = (tokens, index, options, _env, renderer) => {
    const token = tokens[index]
    const alignment = /^text-align:(left|center|right)$/.exec(
      String(token.attrGet('style') ?? '')
    )?.[1]
    if (alignment) {
      token.attrSet('align', alignment)
      token.attrs = token.attrs?.filter(([name]) => name !== 'style') ?? null
    }
    return renderer.renderToken(tokens, index, options)
  }
}

export function resolveMarkdownLink(
  value: string,
  baseUrl: string = defaultBaseUrl
): string | null {
  if (!value.trim()) return null
  try {
    const url = new URL(value, baseUrl)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

export function renderMarkdown(source: string, baseUrl: string = defaultBaseUrl): string {
  const template = document.createElement('template')
  template.innerHTML = sanitizeMarkdownHtml(parser.render(source))

  for (const link of template.content.querySelectorAll('a')) {
    const href = resolveMarkdownLink(link.getAttribute('href') ?? '', baseUrl)
    if (href) link.setAttribute('href', href)
    else link.removeAttribute('href')
  }

  for (const image of template.content.querySelectorAll('img')) {
    const source = image.getAttribute('src') ?? ''
    const src = /^data:image\/(?:png|gif|jpeg|webp);base64,/i.test(source)
      ? source
      : resolveMarkdownLink(source, baseUrl)
    if (src) image.setAttribute('src', src)
    else image.removeAttribute('src')
    image.setAttribute('loading', 'lazy')
    image.setAttribute('decoding', 'async')
  }

  return template.innerHTML
}
