<script setup lang="ts">
import { ElBreadcrumb, ElBreadcrumbItem, ElScrollbar } from 'element-plus'
import { computed } from 'vue'
import { useRoute, type RouteLocationMatched, type RouteLocationRaw } from 'vue-router'
import { useI18n } from 'vue-i18n'

interface SettingsRouteMeta {
  titleKey?: string
  breadcrumb?: boolean
}

interface BreadcrumbItem {
  label: string
  to?: RouteLocationRaw
}

const route = useRoute()
const { t } = useI18n()

function targetOf(record: RouteLocationMatched): RouteLocationRaw {
  // 有具名路由时带上当前 params，没名字的布局记录回退到完整路径
  if (record.name) return { name: record.name, params: route.params }
  return { path: record.path }
}

const breadcrumbs = computed<BreadcrumbItem[]>(() => {
  // 直接读 matched
  const records = route.matched.filter((record) => {
    const meta = record.meta as SettingsRouteMeta
    return Boolean(meta.titleKey) && meta.breadcrumb !== false
  })

  return records.map((record, index) => {
    const meta = record.meta as SettingsRouteMeta
    return {
      label: t(meta.titleKey ?? ''),
      to: index === records.length - 1 ? undefined : targetOf(record)
    }
  })
})
</script>

<template>
  <div class="settings-layout">
    <ElBreadcrumb
      v-if="breadcrumbs.length"
      class="settings-layout__breadcrumb"
      :aria-label="t('settings.breadcrumb')"
    >
      <ElBreadcrumbItem v-for="(item, index) in breadcrumbs" :key="index" :to="item.to">
        {{ item.label }}
      </ElBreadcrumbItem>
    </ElBreadcrumb>

    <ElScrollbar mask="top" class="settings-layout__body">
      <div class="settings-layout__content">
        <RouterView />
      </div>
    </ElScrollbar>
  </div>
</template>

<style scoped>
.settings-layout {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
}

.settings-layout__breadcrumb {
  flex: 0 0 auto;
  padding: 16px 24px 0;
}

.settings-layout__body {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-height: 0;
}

.settings-layout__body > :deep(*) {
  flex: 1 1 0;
  min-height: 0;
}

.settings-layout__content {
  padding: 24px;
}
</style>
