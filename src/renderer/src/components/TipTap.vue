<script lang="ts" setup>
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { ElDropdown, ElDropdownItem, ElDropdownMenu, ElMessageBox } from 'element-plus'
import {
  BoldIcon,
  ChevronDownIcon,
  CodeIcon,
  CodeXmlIcon,
  Heading2Icon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  MinusIcon,
  QuoteIcon,
  Redo2Icon,
  StrikethroughIcon,
  Undo2Icon
} from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    modelValue?: string
    placeholder?: string
    disabled?: boolean
    minHeight?: string
  }>(),
  {
    modelValue: '',
    placeholder: '',
    disabled: false,
    minHeight: '200px'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:markdown': [value: string]
}>()

interface TipTapMark {
  type: string
  attrs?: Record<string, unknown>
}

interface TipTapNode {
  type?: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: TipTapMark[]
  content?: TipTapNode[]
}

function escapeMarkdownText(value: string): string {
  return value.replace(/([\\`*_{}\[\]<>#+.!|~-])/g, '\\$1')
}

function serializeInline(node: TipTapNode): string {
  if (node.type === 'hardBreak') return '\n'

  let value = node.type === 'text' ? escapeMarkdownText(node.text ?? '') : ''
  if (node.type !== 'text') {
    value = (node.content ?? []).map(serializeInline).join('')
  }

  for (const mark of node.marks ?? []) {
    if (mark.type === 'bold') value = `**${value}**`
    else if (mark.type === 'italic') value = `*${value}*`
    else if (mark.type === 'strike') value = `~~${value}~~`
    else if (mark.type === 'code') value = `\`${(node.text ?? '').replace(/`/g, '\\`')}\``
    else if (mark.type === 'link') {
      const href = String(mark.attrs?.href ?? '').replace(/[<>\s]/g, (character) =>
        encodeURIComponent(character)
      )
      value = `[${value}](<${href}>)`
    }
  }

  return value
}

function serializeList(node: TipTapNode, indentation = ''): string {
  const ordered = node.type === 'orderedList'
  const start = Number(node.attrs?.start ?? 1)

  return (node.content ?? [])
    .map((item, index) => {
      const marker = ordered ? `${start + index}. ` : '- '
      const itemContent = item.content ?? []
      const firstBlock = itemContent[0]
      const firstLine = firstBlock ? (firstBlock.content ?? []).map(serializeInline).join('') : ''
      const lines = [`${indentation}${marker}${firstLine}`]

      for (const block of itemContent.slice(1)) {
        if (block.type === 'bulletList' || block.type === 'orderedList') {
          lines.push(serializeList(block, `${indentation}  `))
        } else {
          const serialized = serializeBlock(block)
          if (serialized) lines.push(`${indentation}  ${serialized}`)
        }
      }

      return lines.join('\n')
    })
    .join('\n')
}

function serializeBlock(node: TipTapNode): string {
  const content = node.content ?? []
  if (node.type === 'paragraph') return content.map(serializeInline).join('')
  if (node.type === 'heading') {
    const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)))
    return `${'#'.repeat(level)} ${content.map(serializeInline).join('')}`
  }
  if (node.type === 'bulletList' || node.type === 'orderedList') return serializeList(node)
  if (node.type === 'blockquote') {
    const quote = serializeBlocks(content)
    return quote
      .split('\n')
      .map((line) => (line ? `> ${line}` : '>'))
      .join('\n')
  }
  if (node.type === 'codeBlock') {
    const code = content.map((child) => child.text ?? '').join('')
    const language = String(node.attrs?.language ?? '')
    return `\`\`\`${language}\n${code}\n\`\`\``
  }
  if (node.type === 'horizontalRule') return '---'
  return serializeBlocks(content)
}

function serializeBlocks(nodes: TipTapNode[]): string {
  return nodes.map(serializeBlock).filter(Boolean).join('\n\n')
}

const { t } = useI18n()
const placeholderText = computed(() => props.placeholder || t('newPost.editor.placeholder'))
const editorIsEmpty = ref<boolean>(true)
const editorRevision = ref<number>(0)
const editor = useEditor({
  content: props.modelValue || '<p></p>',
  editable: !props.disabled,
  extensions: [StarterKit],
  editorProps: {
    attributes: {
      'data-placeholder': placeholderText.value
    }
  },
  onUpdate: ({ editor: currentEditor }) => {
    editorIsEmpty.value = currentEditor.isEmpty
    editorRevision.value += 1
    emit('update:modelValue', currentEditor.getHTML())
    emit('update:markdown', serializeBlocks(currentEditor.getJSON().content ?? []))
  },
  onCreate: ({ editor: currentEditor }) => {
    editorIsEmpty.value = currentEditor.isEmpty
    emit('update:markdown', serializeBlocks(currentEditor.getJSON().content ?? []))
  },
  onSelectionUpdate: () => {
    editorRevision.value += 1
  }
})

const isActive = (name: string): boolean => {
  return editor.value?.isActive(name) ?? false
}
const isHeadingActive = (level: 1 | 2 | 3): boolean => {
  return editor.value?.isActive('heading', { level }) ?? false
}
const canUndo = computed(() => {
  return editor.value?.can().undo() ?? false
})
const canRedo = computed(() => {
  return editor.value?.can().redo() ?? false
})
const setBlockFormat = (format: string): void => {
  const currentEditor = editor.value
  if (!currentEditor || props.disabled) return

  const chain = currentEditor.chain().focus()
  if (format === 'paragraph') {
    chain.setParagraph().run()
  } else if (format === 'heading-1') {
    chain.toggleHeading({ level: 1 }).run()
  } else if (format === 'heading-2') {
    chain.toggleHeading({ level: 2 }).run()
  } else if (format === 'heading-3') {
    chain.toggleHeading({ level: 3 }).run()
  }
}

const insertLink = async (): Promise<void> => {
  const currentEditor = editor.value
  if (!currentEditor || props.disabled) return

  if (currentEditor.isActive('link')) {
    currentEditor.chain().focus().extendMarkRange('link').unsetLink().run()
    return
  }

  const currentHref = currentEditor.getAttributes('link').href as string | undefined
  try {
    const { value } = await ElMessageBox.prompt(
      t('newPost.editor.linkPrompt'),
      t('newPost.editor.linkTitle'),
      {
        inputValue: currentHref ?? '',
        inputType: 'url',
        inputPattern: /^https?:\/\/\S+$/i,
        inputErrorMessage: t('newPost.editor.linkError'),
        confirmButtonText: t('newPost.editor.insertLink'),
        cancelButtonText: t('actions.cancel')
      }
    )

    currentEditor.chain().focus().extendMarkRange('link').setLink({ href: value }).run()
  } catch {
    // The user dismissed the link prompt
  }
}

watch(
  () => props.modelValue,
  (value) => {
    const currentEditor = editor.value
    const nextValue = value || '<p></p>'
    if (currentEditor && currentEditor.getHTML() !== nextValue) {
      currentEditor.commands.setContent(nextValue, { emitUpdate: false })
      editorIsEmpty.value = currentEditor.isEmpty
      emit('update:markdown', serializeBlocks(currentEditor.getJSON().content ?? []))
    }
  }
)

watch(
  () => props.disabled,
  (disabled) => editor.value?.setEditable(!disabled)
)

watch(placeholderText, (placeholder) => {
  editor.value?.setOptions({ editorProps: { attributes: { 'data-placeholder': placeholder } } })
})
</script>

<template>
  <section
    class="tip-tap"
    :class="{ 'tip-tap--disabled': props.disabled }"
    :style="{ '--tip-tap-min-height': props.minHeight }"
  >
    <div class="tip-tap__toolbar" role="toolbar" :aria-label="t('newPost.editor.toolbar')">
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :title="t('newPost.editor.undo')"
        :aria-label="t('newPost.editor.undo')"
        :disabled="props.disabled || !canUndo"
        @mousedown.prevent
        @click="editor?.chain().focus().undo().run()"
      >
        <Undo2Icon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :title="t('newPost.editor.redo')"
        :aria-label="t('newPost.editor.redo')"
        :disabled="props.disabled || !canRedo"
        @mousedown.prevent
        @click="editor?.chain().focus().redo().run()"
      >
        <Redo2Icon />
      </button>

      <span class="tip-tap__separator" aria-hidden="true" />

      <ElDropdown :disabled="props.disabled" @command="setBlockFormat">
        <button
          type="button"
          class="tip-tap__toolbar-button tip-tap__block-format"
          :class="{
            'tip-tap__toolbar-button--active':
              isHeadingActive(1) || isHeadingActive(2) || isHeadingActive(3)
          }"
          :title="t('newPost.editor.blockFormat')"
          :aria-label="t('newPost.editor.blockFormat')"
          :disabled="props.disabled"
          @mousedown.prevent
        >
          <Heading2Icon />
          <ChevronDownIcon class="tip-tap__dropdown-indicator" />
        </button>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem command="paragraph">{{ t('newPost.editor.paragraph') }}</ElDropdownItem>
            <ElDropdownItem command="heading-1">{{ t('newPost.editor.heading1') }}</ElDropdownItem>
            <ElDropdownItem command="heading-2">{{ t('newPost.editor.heading2') }}</ElDropdownItem>
            <ElDropdownItem command="heading-3">{{ t('newPost.editor.heading3') }}</ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>

      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('bold') }"
        :title="t('newPost.editor.bold')"
        :aria-label="t('newPost.editor.bold')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().toggleBold().run()"
      >
        <BoldIcon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('italic') }"
        :title="t('newPost.editor.italic')"
        :aria-label="t('newPost.editor.italic')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().toggleItalic().run()"
      >
        <ItalicIcon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('strike') }"
        :title="t('newPost.editor.strike')"
        :aria-label="t('newPost.editor.strike')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().toggleStrike().run()"
      >
        <StrikethroughIcon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('link') }"
        :title="t('newPost.editor.link')"
        :aria-label="t('newPost.editor.link')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="insertLink"
      >
        <LinkIcon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('code') }"
        :title="t('newPost.editor.inlineCode')"
        :aria-label="t('newPost.editor.inlineCode')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().toggleCode().run()"
      >
        <CodeIcon />
      </button>

      <span class="tip-tap__separator" aria-hidden="true" />

      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('bulletList') }"
        :title="t('newPost.editor.bulletList')"
        :aria-label="t('newPost.editor.bulletList')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().toggleBulletList().run()"
      >
        <ListIcon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('orderedList') }"
        :title="t('newPost.editor.orderedList')"
        :aria-label="t('newPost.editor.orderedList')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().toggleOrderedList().run()"
      >
        <ListOrderedIcon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('blockquote') }"
        :title="t('newPost.editor.blockquote')"
        :aria-label="t('newPost.editor.blockquote')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().toggleBlockquote().run()"
      >
        <QuoteIcon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :class="{ 'tip-tap__toolbar-button--active': isActive('codeBlock') }"
        :title="t('newPost.editor.codeBlock')"
        :aria-label="t('newPost.editor.codeBlock')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().toggleCodeBlock().run()"
      >
        <CodeXmlIcon />
      </button>
      <button
        type="button"
        class="tip-tap__toolbar-button"
        :title="t('newPost.editor.horizontalRule')"
        :aria-label="t('newPost.editor.horizontalRule')"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="editor?.chain().focus().setHorizontalRule().run()"
      >
        <MinusIcon />
      </button>
    </div>

    <div
      class="tip-tap__content"
      :class="{ 'tip-tap__content--empty': editorIsEmpty }"
      @click="editor?.commands.focus()"
    >
      <EditorContent :editor="editor" />
    </div>
  </section>
</template>

<style scoped>
.tip-tap {
  overflow: hidden;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  background-color: var(--el-fill-color-blank);
  transition: border-color 0.2s ease;
}

.tip-tap:focus-within {
  border-color: var(--el-color-primary);
}

.tip-tap--disabled {
  cursor: not-allowed;
  background-color: var(--el-fill-color-light);
}

.tip-tap__toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.tip-tap__toolbar-button {
  display: inline-flex;
  flex: 0 0 32px;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: var(--el-border-radius-base);
  color: var(--el-text-color-primary);
  background: transparent;
  cursor: pointer;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.tip-tap__toolbar-button:hover:not(:disabled),
.tip-tap__toolbar-button--active {
  color: var(--el-color-primary);
  background-color: var(--el-fill-color-light);
}

.tip-tap__toolbar-button:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 1px;
}

.tip-tap__toolbar-button:disabled {
  color: var(--el-text-color-placeholder);
  cursor: not-allowed;
}

.tip-tap__toolbar-button :deep(svg) {
  width: 18px;
  height: 18px;
  stroke-width: 1.8;
}

.tip-tap__block-format {
  flex-basis: auto;
  width: auto;
  min-width: 40px;
  padding: 0 5px;
}

.tip-tap__toolbar-button .tip-tap__dropdown-indicator {
  width: 14px;
  height: 14px;
}

.tip-tap__separator {
  flex: 0 0 1px;
  width: 1px;
  height: 22px;
  margin: 0 4px;
  background-color: var(--el-border-color);
}

.tip-tap__content {
  min-height: var(--tip-tap-min-height);
  max-height: 50vh;
  overflow: auto;
  padding: 12px 16px;
  cursor: text;
}

.tip-tap__content :deep(.tiptap) {
  position: relative;
  min-height: calc(var(--tip-tap-min-height) - 24px);
  outline: none;
  color: var(--el-text-color-primary);
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.tip-tap__content--empty :deep(.tiptap)::before {
  position: absolute;
  color: var(--el-text-color-placeholder);
  content: attr(data-placeholder);
  font-style: italic;
  pointer-events: none;
}

.tip-tap__content :deep(.tiptap > :first-child) {
  margin-top: 0;
}

.tip-tap__content :deep(.tiptap > :last-child) {
  margin-bottom: 0;
}

.tip-tap__content :deep(.tiptap h1),
.tip-tap__content :deep(.tiptap h2),
.tip-tap__content :deep(.tiptap h3) {
  margin: 1em 0 0.5em;
  line-height: 1.3;
}

.tip-tap__content :deep(.tiptap h1) {
  font-size: 1.7em;
}

.tip-tap__content :deep(.tiptap h2) {
  font-size: 1.4em;
}

.tip-tap__content :deep(.tiptap h3) {
  font-size: 1.2em;
}

.tip-tap__content :deep(.tiptap ul),
.tip-tap__content :deep(.tiptap ol) {
  padding-left: 1.5em;
}

.tip-tap__content :deep(.tiptap blockquote) {
  margin: 1em 0;
  padding: 0.25em 0 0.25em 1em;
  border-left: 3px solid var(--el-color-primary-light-5);
  color: var(--el-text-color-regular);
}

.tip-tap__content :deep(.tiptap code) {
  padding: 0.15em 0.35em;
  border-radius: 4px;
  background-color: var(--el-fill-color-light);
  font-family: var(--el-font-family);
}

.tip-tap__content :deep(.tiptap pre) {
  overflow-x: auto;
  padding: 12px 14px;
  border-radius: var(--el-border-radius-base);
  background-color: var(--el-fill-color-light);
}

.tip-tap__content :deep(.tiptap pre code) {
  padding: 0;
  background: transparent;
}

.tip-tap__content :deep(.tiptap a) {
  color: var(--el-color-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.tip-tap__content :deep(.tiptap hr) {
  margin: 1.25em 0;
  border: 0;
  border-top: 1px solid var(--el-border-color);
}

@media (max-width: 640px) {
  .tip-tap__toolbar {
    gap: 2px;
    padding: 6px;
  }

  .tip-tap__separator {
    margin: 0 2px;
  }

  .tip-tap__content {
    max-height: 42vh;
    padding: 10px 12px;
  }
}
</style>
