<script setup lang="ts">
import {
  ElSkeleton,
  ElAlert,
  ElCard,
  ElText,
  ElRow,
  ElSpace,
  ElRadio,
  ElRadioGroup,
  ElButton,
  ElDialog,
  ElInput,
  ElCol,
  ElSelect,
  ElSwitch,
  ElTag,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules
} from 'element-plus'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  MIN_SHIPPING_ADDRESS_DETAIL_LENGTH,
  saveShippingAddressRequestSchema,
  type SaveShippingAddressRequest,
  type ShippingAddress,
  type ShippingAddressesResponse,
  type ShippingRegionsResponse
} from '@shared/godothub/shipping'
import { useI18n } from 'vue-i18n'
import {
  createShippingAddress,
  deleteShippingAddress,
  getShippingRegions,
  getUserShippingAddresses,
  setDefaultShippingAddress,
  updateShippingAddress
} from '@renderer/api/shipping'
import { formatShippingRegionAddress } from '@renderer/utils/shipping'
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-vue-next'

const { t } = useI18n()
const key = 'settings.account.shippingAddresses'
const tr = (suffix: string): string => t(key + '.' + suffix)
const loading = ref(true)
const errorMessage = ref('')
const actionErrorMessage = ref('')
const addresses = ref<ShippingAddressesResponse | null>(null)
const regions = ref<ShippingRegionsResponse | null>(null)
const regionsLoading = ref(false)
const regionsErrorMessage = ref('')
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const formErrorMessage = ref('')
const formRef = ref<FormInstance>()
const pending = ref<{ id: string; action: 'delete' | 'default' } | null>(null)
const busy = computed(() => loading.value || saving.value || pending.value !== null)
const defaultAddressId = computed(
  () => addresses.value?.addresses.find((address) => address.is_default)?.id ?? ''
)
let disposed = false
let loadId = 0
let regionsRequest: Promise<void> | null = null
let confirmingDelete = false

function emptyForm(): SaveShippingAddressRequest {
  return {
    recipient: '',
    phone: '',
    province_code: '',
    city_code: '',
    district_code: '',
    detail: '',
    is_default: false
  }
}

const form = reactive<SaveShippingAddressRequest>(emptyForm())
const rules = computed<FormRules<SaveShippingAddressRequest>>(() => ({
  recipient: [
    {
      required: true,
      whitespace: true,
      message: tr('validation.recipientRequired'),
      trigger: 'blur'
    }
  ],
  phone: [
    { required: true, whitespace: true, message: tr('validation.phoneRequired'), trigger: 'blur' }
  ],
  province_code: [
    { required: true, message: tr('validation.provinceRequired'), trigger: 'change' }
  ],
  city_code: [{ required: true, message: tr('validation.cityRequired'), trigger: 'change' }],
  district_code: [
    { required: true, message: tr('validation.districtRequired'), trigger: 'change' }
  ],
  detail: [
    { required: true, whitespace: true, message: tr('validation.detailRequired'), trigger: 'blur' },
    {
      min: MIN_SHIPPING_ADDRESS_DETAIL_LENGTH,
      transform: (value: string) => value.trim(),
      message: t(key + '.validation.detailTooShort', { count: MIN_SHIPPING_ADDRESS_DETAIL_LENGTH }),
      trigger: 'blur'
    }
  ]
}))

const provinceOptions = computed(() =>
  Object.entries(regions.value?.province_list ?? {}).map(([value, label]) => ({ value, label }))
)
const cityOptions = computed(() =>
  Object.entries(regions.value?.city_list ?? {})
    .filter(
      ([code]) => Boolean(form.province_code) && code.slice(0, 2) === form.province_code.slice(0, 2)
    )
    .map(([value, label]) => ({ value, label }))
)
const districtOptions = computed(() =>
  Object.entries(regions.value?.county_list ?? {})
    .filter(([code]) => Boolean(form.city_code) && code.slice(0, 4) === form.city_code.slice(0, 4))
    .map(([value, label]) => ({ value, label }))
)

function onProvinceChanged(): void {
  form.city_code = ''
  form.district_code = ''
  formRef.value?.clearValidate(['city_code', 'district_code'])
}

function onCityChanged(): void {
  form.district_code = ''
  formRef.value?.clearValidate('district_code')
}

function regionText(address: ShippingAddress): string {
  if (regions.value) {
    return formatShippingRegionAddress(
      address.province_code,
      address.city_code,
      address.district_code,
      regions.value
    )
  }
  const names = [address.province, address.city, address.district].filter(Boolean)
  return names.filter((name, index) => name !== names[index - 1]).join('')
}

function preserveAddressOrder(result: ShippingAddressesResponse): ShippingAddressesResponse {
  const currentAddresses = addresses.value?.addresses
  if (!currentAddresses) return result

  const order = new Map(currentAddresses.map((address, index) => [address.id, index]))
  return {
    ...result,
    addresses: [...result.addresses].sort((a, b) => {
      const aIndex = order.get(a.id)
      const bIndex = order.get(b.id)
      if (aIndex === undefined) return bIndex === undefined ? 0 : 1
      if (bIndex === undefined) return -1
      return aIndex - bIndex
    })
  }
}

async function loadAddresses(): Promise<void> {
  if (disposed || saving.value || pending.value || (loading.value && loadId > 0)) return
  const id = ++loadId
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getUserShippingAddresses()
    if (!disposed && id === loadId) addresses.value = result
  } catch {
    if (!disposed && id === loadId) errorMessage.value = key + '.messages.loadFailed'
  } finally {
    if (!disposed && id === loadId) loading.value = false
  }
}

function loadRegions(): Promise<void> {
  if (regionsRequest) return regionsRequest
  regionsLoading.value = true
  regionsErrorMessage.value = ''
  regionsRequest = (async () => {
    try {
      const result = await getShippingRegions()
      if (!disposed) regions.value = result
    } catch {
      if (!disposed) regionsErrorMessage.value = key + '.messages.regionsLoadFailed'
    } finally {
      regionsLoading.value = false
      regionsRequest = null
    }
  })()
  return regionsRequest
}

function openAddressDialog(address?: ShippingAddress): void {
  if (disposed || busy.value) return
  editingId.value = address?.id ?? null
  // 只在用户选择省、市时清空下级；编辑回填不会触发清空
  Object.assign(
    form,
    address
      ? {
          recipient: address.recipient,
          phone: address.phone,
          province_code: address.province_code,
          city_code: address.city_code,
          district_code: address.district_code,
          detail: address.detail,
          is_default: address.is_default
        }
      : emptyForm()
  )
  formErrorMessage.value = ''
  dialogVisible.value = true
  void nextTick(() => formRef.value?.clearValidate())
  if (!regions.value) void loadRegions()
}

async function saveAddress(): Promise<void> {
  if (disposed || busy.value || regionsLoading.value || !regions.value) return
  saving.value = true
  formErrorMessage.value = ''
  try {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid || disposed) return
    const parsed = saveShippingAddressRequestSchema.safeParse(form)
    if (!parsed.success) {
      formErrorMessage.value = key + '.messages.invalidForm'
      return
    }
    const result = editingId.value
      ? await updateShippingAddress(editingId.value, parsed.data)
      : await createShippingAddress(parsed.data)
    if (disposed) return
    addresses.value = preserveAddressOrder(result)
    actionErrorMessage.value = ''
    dialogVisible.value = false
    ElMessage.success({ message: tr('messages.saved'), placement: 'top-right' })
  } catch {
    if (!disposed) formErrorMessage.value = key + '.messages.saveFailed'
  } finally {
    saving.value = false
  }
}

async function onDefaultChanged(id: string | number | boolean | undefined): Promise<void> {
  if (disposed || busy.value || typeof id !== 'string' || id === defaultAddressId.value) return
  pending.value = { id, action: 'default' }
  actionErrorMessage.value = ''
  try {
    const result = await setDefaultShippingAddress(id)
    if (disposed) return
    addresses.value = preserveAddressOrder(result)
    ElMessage.success({ message: tr('messages.defaultUpdated'), placement: 'top-right' })
  } catch {
    if (!disposed) actionErrorMessage.value = key + '.messages.defaultFailed'
  } finally {
    pending.value = null
  }
}

async function removeAddress(address: ShippingAddress): Promise<void> {
  if (disposed || busy.value) return
  pending.value = { id: address.id, action: 'delete' }
  actionErrorMessage.value = ''
  confirmingDelete = true
  try {
    await ElMessageBox.confirm(
      t(key + '.messages.deleteConfirm', { recipient: address.recipient }),
      tr('messages.deleteTitle'),
      {
        type: 'warning',
        confirmButtonText: tr('actions.delete'),
        cancelButtonText: t('actions.cancel')
      }
    )
    confirmingDelete = false
    if (disposed) return
    const result = await deleteShippingAddress(address.id)
    if (disposed) return
    addresses.value = preserveAddressOrder(result)
    ElMessage.success({ message: tr('messages.deleted'), placement: 'top-right' })
  } catch (error) {
    if (!disposed && error !== 'cancel' && error !== 'close') {
      actionErrorMessage.value = key + '.messages.deleteFailed'
    }
  } finally {
    confirmingDelete = false
    pending.value = null
  }
}

onMounted(() => {
  void loadAddresses()
  void loadRegions()
})

onBeforeUnmount(() => {
  disposed = true
  loadId++
  if (confirmingDelete) ElMessageBox.close()
})
</script>

<template>
  <main class="shipping-addresses__body">
    <ElSkeleton v-if="loading" :rows="5" animated />
    <ElAlert v-if="errorMessage" type="error" :closable="false" show-icon :title="t(errorMessage)">
      <ElButton link type="primary" @click="loadAddresses">{{ tr('actions.retry') }}</ElButton>
    </ElAlert>
    <ElAlert
      v-if="actionErrorMessage"
      type="error"
      show-icon
      :title="t(actionErrorMessage)"
      @close="actionErrorMessage = ''"
    />
    <ElAlert
      v-if="regionsErrorMessage && !dialogVisible"
      type="warning"
      :closable="false"
      show-icon
      :title="t(regionsErrorMessage)"
    >
      <ElButton link type="primary" :loading="regionsLoading" @click="loadRegions">{{
        tr('actions.retry')
      }}</ElButton>
    </ElAlert>
    <template v-if="addresses && !loading">
      <div>
        <ElButton
          type="primary"
          :icon="PlusIcon"
          :disabled="busy || !addresses"
          @click="openAddressDialog()"
        >
          {{ tr('actions.addAddress') }}
        </ElButton>
      </div>
      <ElEmpty v-if="addresses.addresses.length === 0" :description="tr('empty')" />
      <ElRadioGroup
        v-else
        :model-value="defaultAddressId"
        :disabled="busy"
        :aria-label="tr('defaultAddress')"
        class="shipping-addresses__list"
        @change="onDefaultChanged"
      >
        <ElCard
          v-for="item in addresses.addresses"
          :key="item.id"
          :shadow="item.is_default ? 'always' : 'never'"
        >
          <ElSpace wrap>
            <ElText type="info">{{ regionText(item) }}</ElText>
            <ElTag v-if="item.is_default" size="small">{{ tr('defaultAddress') }}</ElTag>
          </ElSpace>
          <ElRow>
            <ElText size="large" tag="b" class="shipping-addresses__detail">
              {{ item.detail }}
            </ElText>
          </ElRow>
          <ElSpace wrap>
            <ElText>{{ item.recipient }}</ElText>
            <ElText>{{ item.phone }}</ElText>
          </ElSpace>
          <template #footer>
            <ElRow align="middle" justify="space-between" class="shipping-addresses__footer">
              <ElRadio :value="item.id">{{
                tr(
                  pending?.id === item.id && pending.action === 'default'
                    ? 'actions.settingDefault'
                    : 'actions.setAsDefault'
                )
              }}</ElRadio>
              <ElSpace wrap>
                <ElButton :icon="PencilIcon" :disabled="busy" @click="openAddressDialog(item)">{{
                  tr('actions.edit')
                }}</ElButton>
                <ElButton
                  :icon="Trash2Icon"
                  type="danger"
                  plain
                  :disabled="busy"
                  :loading="pending?.id === item.id && pending.action === 'delete'"
                  @click="removeAddress(item)"
                >
                  {{ tr('actions.delete') }}
                </ElButton>
              </ElSpace>
            </ElRow>
          </template>
        </ElCard>
      </ElRadioGroup>
    </template>
  </main>
  <ElDialog
    v-model="dialogVisible"
    :title="tr(editingId ? 'actions.editAddress' : 'actions.addAddress')"
    width="min(640px, calc(100vw - 32px))"
    align-center
    destroy-on-close
    :close-on-click-modal="!saving"
    :close-on-press-escape="!saving"
    :show-close="!saving"
  >
    <ElAlert
      v-if="formErrorMessage"
      type="error"
      :closable="false"
      show-icon
      :title="t(formErrorMessage)"
      class="shipping-addresses__notice"
    />
    <ElAlert
      v-if="regionsErrorMessage"
      type="error"
      :closable="false"
      show-icon
      :title="t(regionsErrorMessage)"
      class="shipping-addresses__notice"
    >
      <ElButton
        link
        type="primary"
        :loading="regionsLoading"
        :disabled="saving"
        @click="loadRegions"
        >{{ tr('actions.retry') }}</ElButton
      >
    </ElAlert>
    <ElForm
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      :disabled="saving"
      @submit.prevent="saveAddress"
    >
      <ElFormItem :label="tr('recipient')" prop="recipient" for="shipping-recipient">
        <ElInput id="shipping-recipient" v-model="form.recipient" autocomplete="shipping name" />
      </ElFormItem>
      <ElFormItem :label="tr('phoneNumber')" prop="phone" for="shipping-phone">
        <ElInput
          id="shipping-phone"
          v-model="form.phone"
          type="tel"
          inputmode="tel"
          autocomplete="shipping tel"
        />
      </ElFormItem>
      <ElRow :gutter="8">
        <ElCol :xs="24" :sm="8">
          <ElFormItem :label="tr('province')" prop="province_code" for="shipping-province">
            <ElSelect
              id="shipping-province"
              v-model="form.province_code"
              :options="provinceOptions"
              :loading="regionsLoading"
              :disabled="regionsLoading || !regions"
              filterable
              @change="onProvinceChanged"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :xs="24" :sm="8">
          <ElFormItem :label="tr('city')" prop="city_code" for="shipping-city">
            <ElSelect
              id="shipping-city"
              v-model="form.city_code"
              :options="cityOptions"
              :disabled="!form.province_code || regionsLoading || !regions"
              filterable
              @change="onCityChanged"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :xs="24" :sm="8">
          <ElFormItem :label="tr('district')" prop="district_code" for="shipping-district">
            <ElSelect
              id="shipping-district"
              v-model="form.district_code"
              :options="districtOptions"
              :disabled="!form.city_code || regionsLoading || !regions"
              filterable
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem :label="tr('streetAddress')" prop="detail" for="shipping-detail">
        <ElInput
          id="shipping-detail"
          v-model="form.detail"
          type="textarea"
          :minlength="MIN_SHIPPING_ADDRESS_DETAIL_LENGTH"
          :rows="3"
          autocomplete="shipping street-address"
        />
      </ElFormItem>
      <ElFormItem :label="tr('actions.setAsDefault')" prop="is_default">
        <ElSwitch v-model="form.is_default" :aria-label="tr('actions.setAsDefault')" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="saving" @click="dialogVisible = false">
        {{ t('actions.cancel') }}
      </ElButton>
      <ElButton
        type="primary"
        :loading="saving"
        :disabled="regionsLoading || !regions"
        @click="saveAddress"
      >
        {{ t('actions.save') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.shipping-addresses__body,
.shipping-addresses__list {
  display: grid;
  width: 100%;
  gap: 12px;
}

.shipping-addresses__footer {
  gap: 8px;
}

.shipping-addresses__detail {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.shipping-addresses__notice {
  margin-bottom: 16px;
}
</style>
