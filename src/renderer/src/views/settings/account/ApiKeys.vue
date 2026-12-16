<script setup lang="ts">
import { createApiKey, listApiKeys, revokeApiKey } from '@renderer/api/api-keys'
import type { ApiKeyRecord, ApiKeyScope } from '@shared/godothub/api-keys'
import {
  ElAlert,
  ElButton,
  ElCheckbox,
  ElCheckboxGroup,
  ElDialog,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElOption,
  ElRow,
  ElSelect,
  ElSkeleton,
  ElTable,
  ElTableColumn,
  ElTag,
  ElText
} from 'element-plus'
import { CopyIcon, PlusIcon, Trash2Icon } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useI18n } from 'vue-i18n'

type ExpiryChoice = 7 | 30 | 90 | 365 | 'permanent'

const { t, locale } = useI18n()
const key = 'settings.account.apiKeys'
const tr = (path: string): string => t(`${key}.${path}`)
const loading = ref(true)
const loaded = ref(false)
const loadError = ref(false)
const keys = ref<ApiKeyRecord[]>([])
const createDialogVisible = ref(false)
const creating = ref(false)
const createError = ref(false)
const createdSecret = ref('')
const createdKeyName = ref('')
const secretDialogVisible = ref(false)
const revokeDialogVisible = ref(false)
const revoking = ref(false)
const revokeError = ref(false)
const keyToRevoke = ref<ApiKeyRecord | null>(null)
const form = reactive<{ name: string; expiresInDays: ExpiryChoice; scopes: ApiKeyScope[] }>({
  name: '',
  expiresInDays: 30,
  scopes: ['community:write', 'resources:write']
})
const canCreate = computed(() => form.name.trim().length > 0 && form.scopes.length > 0)
const expiryOptions: ExpiryChoice[] = [7, 30, 90, 365, 'permanent']
let disposed = false
let loadId = 0

function formatTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)
}

function scopeLabel(scope: string): string {
  if (scope === 'community:write') return tr('scopes.communityWrite')
  if (scope === 'resources:write') return tr('scopes.resourcesWrite')
  return scope
}

async function loadKeys(): Promise<void> {
  const id = ++loadId
  loading.value = true
  loadError.value = false
  try {
    const response = await listApiKeys()
    if (disposed || id !== loadId) return
    keys.value = response.data.keys
    loaded.value = true
  } catch {
    if (!disposed && id === loadId) loadError.value = true
  } finally {
    if (!disposed && id === loadId) loading.value = false
  }
}

function openCreateDialog(): void {
  form.name = ''
  form.expiresInDays = 30
  form.scopes = ['community:write', 'resources:write']
  createError.value = false
  createDialogVisible.value = true
}

async function submitCreate(): Promise<void> {
  if (disposed || creating.value || !canCreate.value) return
  creating.value = true
  createError.value = false
  try {
    const response = await createApiKey({
      name: form.name.trim(),
      expires_in_days: form.expiresInDays === 'permanent' ? null : form.expiresInDays,
      scopes: [...form.scopes]
    })
    if (disposed) return
    keys.value = [response.data.key, ...keys.value]
    createdSecret.value = response.data.secret
    createdKeyName.value = response.data.key.name
    createDialogVisible.value = false
  } catch {
    if (!disposed) createError.value = true
  } finally {
    creating.value = false
  }
}

function revealCreatedSecret(): void {
  if (!disposed && createdSecret.value) secretDialogVisible.value = true
}

function clearCreatedSecret(): void {
  createdSecret.value = ''
  createdKeyName.value = ''
}

async function copySecret(): Promise<void> {
  if (!createdSecret.value) return
  try {
    await navigator.clipboard.writeText(createdSecret.value)
    ElMessage.success({ message: tr('messages.copied'), placement: 'top-right' })
  } catch {
    ElMessage.error({ message: tr('messages.copyFailed'), placement: 'top-right' })
  }
}

function openRevokeDialog(apiKey: ApiKeyRecord): void {
  keyToRevoke.value = apiKey
  revokeError.value = false
  revokeDialogVisible.value = true
}

async function confirmRevoke(): Promise<void> {
  const apiKey = keyToRevoke.value
  if (disposed || revoking.value || !apiKey) return
  revoking.value = true
  revokeError.value = false
  try {
    const response = await revokeApiKey(apiKey.id)
    if (disposed) return
    if (!response.data.removed) {
      revokeError.value = true
      return
    }
    keys.value = keys.value.filter((item) => item.id !== apiKey.id)
    revokeDialogVisible.value = false
    ElMessage.success({ message: tr('messages.revoked'), placement: 'top-right' })
  } catch {
    if (!disposed) revokeError.value = true
  } finally {
    revoking.value = false
  }
}

onMounted(() => void loadKeys())
onBeforeRouteLeave(() => {
  if (creating.value || revoking.value) {
    ElMessage.warning({ message: tr('messages.waitForRequest'), placement: 'top-right' })
    return false
  }
  if (createdSecret.value) {
    ElMessage.warning({ message: tr('messages.finishSecret'), placement: 'top-right' })
    return false
  }
  return true
})
onBeforeUnmount(() => {
  disposed = true
  loadId += 1
  clearCreatedSecret()
})
</script>

<template>
  <main class="api-keys">
    <div class="api-keys__toolbar">
      <ElButton type="primary" :icon="PlusIcon" :disabled="!loaded" @click="openCreateDialog">
        {{ tr('createKey') }}
      </ElButton>
    </div>

    <ElSkeleton v-if="loading && !loaded" :rows="5" animated />
    <ElAlert
      v-else-if="loadError"
      type="error"
      show-icon
      :closable="false"
      :title="tr('messages.loadFailed')"
    >
      <ElButton link type="primary" :loading="loading" @click="loadKeys">
        {{ tr('actions.retry') }}
      </ElButton>
    </ElAlert>
    <ElEmpty v-else-if="keys.length === 0" :description="tr('noAPIKeysYet')" />
    <ElTable v-else :data="keys" row-key="id" class="api-keys__table">
      <ElTableColumn :label="tr('columns.name')" min-width="180">
        <template #default="{ row }">
          <div class="api-keys__identity">
            <ElRow>
              <ElText size="large" tag="b" truncated>{{ row.name }}</ElText>
            </ElRow>
            <ElRow>
              <ElText type="info" tag="code" truncated>{{ row.prefix }}...</ElText>
            </ElRow>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="tr('columns.scopes')" min-width="190">
        <template #default="{ row }">
          <div class="api-keys__scopes">
            <ElTag v-for="scope in row.scopes" :key="scope" size="small" type="info">
              {{ scopeLabel(scope) }}
            </ElTag>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="tr('columns.created')" min-width="160">
        <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
      </ElTableColumn>
      <ElTableColumn :label="tr('columns.expires')" min-width="160">
        <template #default="{ row }">
          {{ row.expires_at ? formatTime(row.expires_at) : tr('neverExpires') }}
        </template>
      </ElTableColumn>
      <ElTableColumn :label="tr('columns.lastUsed')" min-width="160">
        <template #default="{ row }">
          {{ row.last_used_at ? formatTime(row.last_used_at) : tr('neverUsed') }}
        </template>
      </ElTableColumn>
      <ElTableColumn :label="tr('columns.actions')" width="92" fixed="right" align="center">
        <template #default="{ row }">
          <ElButton
            text
            type="danger"
            :icon="Trash2Icon"
            :aria-label="tr('actions.revoke')"
            @click="openRevokeDialog(row as ApiKeyRecord)"
          />
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog
      v-model="createDialogVisible"
      :title="tr('createKey')"
      width="min(480px, calc(100vw - 32px))"
      align-center
      destroy-on-close
      :close-on-click-modal="!creating"
      :close-on-press-escape="!creating"
      :show-close="!creating"
      @closed="revealCreatedSecret"
    >
      <ElAlert
        v-if="createError"
        type="error"
        :closable="false"
        show-icon
        :title="tr('messages.createFailed')"
        class="api-keys__notice"
      />
      <ElForm label-position="top" @submit.prevent="submitCreate">
        <ElFormItem :label="tr('fields.name')">
          <ElInput
            v-model="form.name"
            :placeholder="tr('fields.namePlaceholder')"
            :disabled="creating"
            maxlength="80"
            show-word-limit
            autocomplete="off"
          />
        </ElFormItem>
        <ElFormItem :label="tr('fields.expires')">
          <ElSelect v-model="form.expiresInDays" :disabled="creating" class="api-keys__select">
            <ElOption
              v-for="option in expiryOptions"
              :key="option"
              :value="option"
              :label="
                option === 'permanent'
                  ? tr('neverExpires')
                  : t(`${key}.expiryDays`, { count: option })
              "
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="tr('fields.scopes')">
          <ElCheckboxGroup v-model="form.scopes" :disabled="creating" class="api-keys__checkboxes">
            <ElCheckbox value="community:write">{{ tr('scopes.communityWrite') }}</ElCheckbox>
            <ElCheckbox value="resources:write">{{ tr('scopes.resourcesWrite') }}</ElCheckbox>
          </ElCheckboxGroup>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton :disabled="creating" @click="createDialogVisible = false">
          {{ tr('actions.cancel') }}
        </ElButton>
        <ElButton type="primary" :disabled="!canCreate" :loading="creating" @click="submitCreate">
          {{ tr('createKey') }}
        </ElButton>
      </template>
    </ElDialog>

    <ElDialog
      v-model="secretDialogVisible"
      :title="tr('messages.createdTitle')"
      width="min(560px, calc(100vw - 32px))"
      align-center
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      :show-close="false"
      @closed="clearCreatedSecret"
    >
      <ElAlert
        type="warning"
        show-icon
        :closable="false"
        :title="tr('messages.secretShownOnce')"
        class="api-keys__notice"
      />
      <p class="api-keys__secret-name">{{ createdKeyName }}</p>
      <ElInput
        :model-value="createdSecret"
        type="textarea"
        :rows="3"
        readonly
        class="api-keys__secret"
      />
      <template #footer>
        <ElButton :icon="CopyIcon" @click="copySecret">{{ tr('actions.copy') }}</ElButton>
        <ElButton type="primary" @click="secretDialogVisible = false">
          {{ tr('actions.done') }}
        </ElButton>
      </template>
    </ElDialog>

    <ElDialog
      v-model="revokeDialogVisible"
      :title="tr('actions.revoke')"
      width="min(440px, calc(100vw - 32px))"
      align-center
      destroy-on-close
      :close-on-click-modal="!revoking"
      :close-on-press-escape="!revoking"
      :show-close="!revoking"
      @closed="keyToRevoke = null"
    >
      <ElAlert
        v-if="revokeError"
        type="error"
        :closable="false"
        show-icon
        :title="tr('messages.revokeFailed')"
        class="api-keys__notice"
      />
      <p v-if="keyToRevoke" class="api-keys__revoke-prompt">
        {{ t(`${key}.messages.revokeConfirm`, { name: keyToRevoke.name }) }}
      </p>
      <template #footer>
        <ElButton :disabled="revoking" @click="revokeDialogVisible = false">
          {{ tr('actions.cancel') }}
        </ElButton>
        <ElButton type="danger" :loading="revoking" @click="confirmRevoke">
          {{ tr('actions.revoke') }}
        </ElButton>
      </template>
    </ElDialog>
  </main>
</template>

<style scoped>
.api-keys {
  display: grid;
  min-width: 0;
  gap: 12px;
}

.api-keys__toolbar {
  display: flex;
  justify-content: flex-start;
}

.api-keys__table {
  width: 100%;
  min-width: 0;
}

.api-keys__identity {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.api-keys__scopes {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.api-keys__notice {
  margin-bottom: 16px;
}

.api-keys__select {
  width: 100%;
}

.api-keys__checkboxes {
  display: grid;
  gap: 4px;
}

.api-keys__checkboxes :deep(.el-checkbox) {
  margin-right: 0;
}

.api-keys__secret-name,
.api-keys__revoke-prompt {
  margin: 0 0 12px;
}

.api-keys__secret :deep(textarea) {
  font-family: monospace;
  overflow-wrap: anywhere;
}
</style>
