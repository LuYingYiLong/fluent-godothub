<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { InfoBar, MenuFlyout } from 'winuionweb'
import { renderMarkdown, resolveMarkdownLink } from '@renderer/utils/markdown'
import { getLegacyWinUIComponents } from '@renderer/plugins/legacy-winui'

defineOptions({
  components: getLegacyWinUIComponents(['MenuFlyoutItem', 'MenuFlyoutSeparator'])
})

const props = withDefaults(defineProps<{ source: string; baseUrl?: string }>(), {
  baseUrl: 'https://godothub.com/'
})
const { t } = useI18n()
const contentRef = ref<HTMLElement | null>(null)
const menuRef = ref<InstanceType<typeof MenuFlyout> | null>(null)
const html = computed(() => renderMarkdown(props.source, props.baseUrl))
const selectedText = ref('')
const allText = ref('')
const linkUrl = ref('')
const codeText = ref<string | null>(null)
const copyFailed = ref(false)
let disposed = false

function resetMenu(): void {
  menuRef.value?.Hide(false)
  selectedText.value = ''
  allText.value = ''
  linkUrl.value = ''
  codeText.value = null
  copyFailed.value = false
}

watch(() => [props.source, props.baseUrl], resetMenu)
onBeforeUnmount(() => {
  disposed = true
  menuRef.value?.Hide(false)
})

function getOwnedSelection(): Selection | null {
  const content = contentRef.value
  const selection = window.getSelection()
  if (
    !content ||
    !selection ||
    selection.isCollapsed ||
    selection.rangeCount === 0 ||
    !selection.anchorNode ||
    !selection.focusNode ||
    !content.contains(selection.anchorNode) ||
    !content.contains(selection.focusNode)
  )
    return null
  return selection
}

async function showMenu(
  target: EventTarget | null,
  clientX: number,
  clientY: number
): Promise<void> {
  const content = contentRef.value
  if (!content || !menuRef.value) return
  // 在菜单获得焦点前保存快照，复制操作不再依赖实时选区
  selectedText.value = getOwnedSelection()?.toString() ?? ''
  allText.value = content.innerText
  copyFailed.value = false
  const element = target instanceof Element ? target : null
  const link = element?.closest('a[href]')
  linkUrl.value =
    link && content.contains(link)
      ? (resolveMarkdownLink(link.getAttribute('href') ?? '', props.baseUrl) ?? '')
      : ''
  const code = element?.closest('pre')?.querySelector('code')
  codeText.value = code && content.contains(code) ? (code.textContent ?? '') : null
  const rect = content.getBoundingClientRect()
  try {
    await menuRef.value.ShowAt(content, {
      Position: { X: clientX - rect.left, Y: clientY - rect.top },
      ShowMode: 'Standard'
    })
  } catch (error) {
    console.error('Failed to open the Markdown context menu', error)
  }
}

function onContextMenu(event: MouseEvent): void {
  void showMenu(event.target, event.clientX, event.clientY)
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return
  event.preventDefault()
  event.stopPropagation()
  const range = getOwnedSelection()?.getRangeAt(0)
  const target = event.target instanceof Element ? event.target : contentRef.value
  const rect = range?.getBoundingClientRect() ?? target?.getBoundingClientRect()
  if (rect) void showMenu(event.target, rect.left, rect.bottom)
}

function preserveSelection(event: MouseEvent): void {
  if (event.button === 2) event.preventDefault()
}

async function copyText(text: string): Promise<void> {
  const source = props.source
  try {
    await navigator.clipboard.writeText(text)
  } catch (error) {
    if (!disposed && source === props.source) copyFailed.value = true
    console.error('Failed to copy Markdown text', error)
  }
}

function openLink(): void {
  if (linkUrl.value) window.open(linkUrl.value, '_blank', 'noopener,noreferrer')
}
</script>

<template>
  <!-- 内容经 markdown-it 禁用原始 HTML 后，再由 DOMPurify 独立白名单清洗 -->
  <!-- eslint-disable vue/no-v-html -->
  <div
    ref="contentRef"
    class="markdown-content"
    role="region"
    :aria-label="t('markdown.content')"
    tabindex="0"
    @contextmenu.prevent.stop="onContextMenu"
    @mousedown="preserveSelection"
    @keydown="onKeyDown"
    v-html="html"
  />
  <!-- eslint-enable vue/no-v-html -->
  <InfoBar
    v-if="copyFailed"
    IsOpen="True"
    IsClosable="False"
    Severity="Warning"
    :Title="t('markdown.copyFailed')"
    Message=""
  />
  <MenuFlyout ref="menuRef">
    <MenuFlyoutItem
      :Text="t('markdown.copy')"
      :IsEnabled="selectedText.length > 0"
      @click="copyText(selectedText)"
    />
    <MenuFlyoutItem
      :Text="t('markdown.copyAll')"
      :IsEnabled="allText.length > 0"
      @click="copyText(allText)"
    />
    <MenuFlyoutItem
      v-if="codeText !== null"
      :Text="t('markdown.copyCode')"
      @click="copyText(codeText ?? '')"
    />
    <MenuFlyoutSeparator v-if="linkUrl" />
    <MenuFlyoutItem v-if="linkUrl" :Text="t('markdown.openLink')" @click="openLink" />
    <MenuFlyoutItem v-if="linkUrl" :Text="t('markdown.copyLink')" @click="copyText(linkUrl)" />
  </MenuFlyout>
</template>

<style scoped>
.markdown-content {
  min-width: 0;
  max-width: 100%;
  --markdown-code-comment: #6a737d;
  --markdown-code-keyword: #d73a49;
  --markdown-code-string: #032f62;
  --markdown-code-number: #005cc5;
  --markdown-code-title: #6f42c1;
  --markdown-code-built-in: #e36209;
  --markdown-code-variable: #e36209;
  color: var(--TextFillColorPrimaryBrush, var(--text-primary, inherit));
  font-family: inherit;
  font-size: 14px;
  line-height: 1.7;
  overflow-wrap: anywhere;
  user-select: text;
  -webkit-app-region: no-drag;
}

:global(.theme-dark) .markdown-content {
  --markdown-code-comment: #8b949e;
  --markdown-code-keyword: #ff7b72;
  --markdown-code-string: #a5d6ff;
  --markdown-code-number: #79c0ff;
  --markdown-code-title: #d2a8ff;
  --markdown-code-built-in: #ffa657;
  --markdown-code-variable: #ffa657;
}

.markdown-content:focus-visible {
  outline: 2px solid var(--AccentTextFillColorPrimaryBrush, var(--accent));
  outline-offset: 4px;
  border-radius: 4px;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4),
.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  margin: 1em 0 0.5em;
  font-weight: 600;
  line-height: 1.35;
}

.markdown-content :deep(h1) {
  font-size: 1.75em;
}
.markdown-content :deep(h2) {
  font-size: 1.5em;
}
.markdown-content :deep(h3) {
  font-size: 1.25em;
}
.markdown-content :deep(h4),
.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  font-size: 1em;
}

.markdown-content :deep(p),
.markdown-content :deep(ul),
.markdown-content :deep(ol),
.markdown-content :deep(pre),
.markdown-content :deep(blockquote),
.markdown-content :deep(table) {
  margin: 0 0 0.85em;
}
.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  padding-inline-start: 1.6em;
}
.markdown-content :deep(li + li) {
  margin-top: 0.2em;
}
.markdown-content :deep(li > p:last-child) {
  margin-bottom: 0;
}
.markdown-content :deep(strong),
.markdown-content :deep(b) {
  font-weight: 600;
}

.markdown-content :deep(a) {
  color: var(--AccentTextFillColorPrimaryBrush, var(--accent));
  text-decoration: underline;
  text-underline-offset: 2px;
}

.markdown-content :deep(code) {
  padding: 2px 5px;
  border-radius: 4px;
  background: var(--SubtleFillColorSecondaryBrush, var(--subtle-secondary));
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
  font-size: 0.9em;
  font-weight: 400;
}

.markdown-content :deep(pre) {
  max-width: 100%;
  padding: 12px;
  overflow-x: auto;
  border: 1px solid var(--CardStrokeColorDefaultBrush, var(--card-stroke));
  border-radius: 8px;
  background: var(--SubtleFillColorSecondaryBrush, var(--subtle-secondary));
  white-space: pre;
  tab-size: 2;
}

.markdown-content :deep(pre code) {
  padding: 0;
  border-radius: 0;
  background: transparent;
  white-space: inherit;
}

.markdown-content :deep(.hljs-comment),
.markdown-content :deep(.hljs-quote) {
  color: var(--markdown-code-comment);
  font-style: italic;
}

.markdown-content :deep(.hljs-keyword),
.markdown-content :deep(.hljs-selector-tag),
.markdown-content :deep(.hljs-literal),
.markdown-content :deep(.hljs-doctag) {
  color: var(--markdown-code-keyword);
}

.markdown-content :deep(.hljs-string),
.markdown-content :deep(.hljs-regexp),
.markdown-content :deep(.hljs-addition) {
  color: var(--markdown-code-string);
}

.markdown-content :deep(.hljs-number),
.markdown-content :deep(.hljs-symbol),
.markdown-content :deep(.hljs-bullet) {
  color: var(--markdown-code-number);
}

.markdown-content :deep(.hljs-title),
.markdown-content :deep(.hljs-section) {
  color: var(--markdown-code-title);
}

.markdown-content :deep(.hljs-built_in),
.markdown-content :deep(.hljs-type),
.markdown-content :deep(.hljs-attr),
.markdown-content :deep(.hljs-attribute) {
  color: var(--markdown-code-built-in);
}

.markdown-content :deep(.hljs-variable),
.markdown-content :deep(.hljs-template-variable),
.markdown-content :deep(.hljs-meta) {
  color: var(--markdown-code-variable);
}

.markdown-content :deep(.hljs-deletion) {
  color: var(--markdown-code-keyword);
}

.markdown-content :deep(.hljs-strong) {
  font-weight: 700;
}

.markdown-content :deep(.hljs-emphasis) {
  font-style: italic;
}

.markdown-content :deep(blockquote) {
  padding: 8px 12px;
  border-inline-start: 3px solid var(--AccentTextFillColorPrimaryBrush, var(--accent));
  color: var(--TextFillColorSecondaryBrush, var(--text-secondary));
  background: var(--SubtleFillColorSecondaryBrush, var(--subtle-secondary));
}

.markdown-content :deep(blockquote > :last-child) {
  margin-bottom: 0;
}
.markdown-content :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0.5em 0;
  border-radius: 4px;
}

.markdown-content :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
}

.markdown-content :deep(th),
.markdown-content :deep(td) {
  padding: 8px 12px;
  border: 1px solid var(--CardStrokeColorDefaultBrush, var(--card-stroke));
  text-align: start;
}

.markdown-content :deep(th) {
  font-weight: 600;
  background: var(--SubtleFillColorSecondaryBrush, var(--subtle-secondary));
}

.markdown-content :deep([align='center']) {
  text-align: center;
}

.markdown-content :deep([align='right']) {
  text-align: right;
}

.markdown-content :deep(hr) {
  margin: 1em 0;
  border: 0;
  border-top: 1px solid var(--CardStrokeColorDefaultBrush, var(--card-stroke));
}

.markdown-content :deep(:first-child) {
  margin-top: 0;
}
.markdown-content :deep(:last-child) {
  margin-bottom: 0;
}
</style>
