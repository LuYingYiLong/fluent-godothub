import { compareEngineVersions } from '../../../shared/godot-engine'
import type {
  EngineArch,
  EngineBuild,
  EngineChannel,
  EngineEdition,
  EnginePlatform,
  EngineReleaseGroup
} from '../../../shared/godot-engine'

export interface EngineSeries {
  key: string
  channel: EngineChannel
  label: string
  major: number
  minor: number
  // 该系列最高补丁版本
  latestVersion: string
  versions: EngineReleaseGroup[]
  // 是否包含全局最新版本
  isLatest: boolean
  // 是否属于当前最新的大版本（4.x）
  isCurrentMajor: boolean
  // 是否属于旧的大版本（3.x/2.x/1.x）
  isLegacy: boolean
}

export interface EngineBuildGroup {
  key: string
  // editor 分组保留平台，其余产物为 null
  platform: EnginePlatform | null
  builds: EngineBuild[]
}

export interface EnginePlatformTarget {
  platform: EnginePlatform
  arch: EngineArch
}

const PLATFORM_ORDER: EnginePlatform[] = [
  'windows',
  'linux',
  'macos',
  'web',
  'android',
  'source',
  'sdk'
]

const KIND_GROUP_ORDER = [
  'editor',
  'export_templates',
  'headless',
  'server',
  'web_editor',
  'android_editor',
  'sdk',
  'source'
] as const

function splitVersion(version: string): { major: number; minor: number } {
  const parts = version.split('.')
  return {
    major: Number.parseInt(parts[0] ?? '', 10) || 0,
    minor: Number.parseInt(parts[1] ?? '', 10) || 0
  }
}

/**
 * 把扁平的版本列表推导成「系列 → 补丁版本」两层结构
 * 系列 = major.minor，标签（最新/当前大版本/旧版）全部由数据推导，不硬编码版本号
 */
export function groupEngineSeries(
  releases: EngineReleaseGroup[],
  latestVersion: string | null
): EngineSeries[] {
  const map = new Map<string, EngineSeries>()

  for (const release of releases) {
    const { major, minor } = splitVersion(release.version)
    const key = `${release.channel}:${major}.${minor}`

    let series = map.get(key)
    if (!series) {
      series = {
        key,
        channel: release.channel,
        label: `${major}.${minor}.x`,
        major,
        minor,
        latestVersion: release.version,
        versions: [],
        isLatest: false,
        isCurrentMajor: false,
        isLegacy: false
      }
      map.set(key, series)
    }

    series.versions.push(release)
    if (compareEngineVersions(release.version, series.latestVersion) > 0) {
      series.latestVersion = release.version
    }
  }

  const list = [...map.values()].sort(
    (a, b) => b.major - a.major || b.minor - a.minor || a.channel.localeCompare(b.channel)
  )
  const newestMajor = list[0]?.major ?? 0

  for (const series of list) {
    series.versions.sort((a, b) => compareEngineVersions(b.version, a.version))
    series.isLatest =
      latestVersion !== null && series.versions.some((item) => item.version === latestVersion)
    series.isCurrentMajor = series.major === newestMajor
    series.isLegacy = series.major < newestMajor
  }

  return list
}

/** 默认折叠旧版系列，避免左栏被 1.x/2.x 撑满 */
export function splitLegacySeries(
  series: EngineSeries[],
  showLegacy: boolean
): { visible: EngineSeries[]; hiddenCount: number } {
  if (showLegacy) return { visible: series, hiddenCount: 0 }

  const visible = series.filter((item) => !item.isLegacy)
  return { visible, hiddenCount: series.length - visible.length }
}

// 切换系列时回退到该系列最新补丁
export function selectEngineRelease(
  series: EngineSeries | null | undefined,
  version: string | null
): EngineReleaseGroup | null {
  if (!series) return null
  return series.versions.find((item) => item.version === version) ?? series.versions[0] ?? null
}

// editor 按平台分组，其余产物按种类单独成组
export function groupEngineBuilds(builds: EngineBuild[]): EngineBuildGroup[] {
  const groups = new Map<string, EngineBuildGroup>()

  for (const build of builds) {
    const key = build.kind === 'editor' ? `editor:${build.platform ?? 'unknown'}` : build.kind
    let group = groups.get(key)
    if (!group) {
      group = {
        key,
        platform: build.kind === 'editor' ? build.platform : null,
        builds: []
      }
      groups.set(key, group)
    }
    group.builds.push(build)
  }

  return [...groups.values()].sort((a, b) => {
    const aKind = a.key.split(':')[0]
    const bKind = b.key.split(':')[0]
    const kindDiff =
      KIND_GROUP_ORDER.indexOf(aKind as (typeof KIND_GROUP_ORDER)[number]) -
      KIND_GROUP_ORDER.indexOf(bKind as (typeof KIND_GROUP_ORDER)[number])
    if (kindDiff !== 0) return kindDiff

    const aPlatform = PLATFORM_ORDER.indexOf(a.platform ?? 'source')
    const bPlatform = PLATFORM_ORDER.indexOf(b.platform ?? 'source')
    return aPlatform - bPlatform
  })
}

function mapArch(arch: string | undefined): EngineArch | null {
  switch (arch) {
    case 'x64':
    case 'x86_64':
      return 'x86_64'
    case 'ia32':
    case 'x86':
    case 'x86_32':
      return 'x86_32'
    case 'arm64':
      return 'arm64'
    case 'arm':
      return 'arm32'
    default:
      return null
  }
}

// process.platform + process.arch → 引擎平台/架构，未知平台回退到 Windows x64
export function resolvePlatformTarget(platform: string, arch?: string): EnginePlatformTarget {
  switch (platform) {
    case 'win32':
      return { platform: 'windows', arch: mapArch(arch) ?? 'x86_64' }
    case 'darwin':
      // macOS 官方只提供 universal 包
      // arm64 也走 universal
      return { platform: 'macos', arch: 'universal' }
    case 'linux':
      return { platform: 'linux', arch: mapArch(arch) ?? 'x86_64' }
    default:
      return { platform: 'windows', arch: 'x86_64' }
  }
}

/**
 * 选出当前平台最合适的编辑器产物
 * 精确匹配 → 同平台任意架构 → 任意平台 → 兜底 standard
 * 老版本没有 arm64 或 macOS 只有 universal 时不会返回 null
 */
export function pickEngineBuild(
  builds: EngineBuild[],
  target: EnginePlatformTarget,
  edition: EngineEdition = 'standard'
): EngineBuild | null {
  const editors = builds.filter((build) => build.kind === 'editor')
  if (editors.length === 0) return null

  const samePlatform = editors.filter((build) => build.platform === target.platform)

  return (
    samePlatform.find((build) => build.arch === target.arch && build.edition === edition) ??
    samePlatform.find((build) => build.arch === 'universal' && build.edition === edition) ??
    samePlatform.find((build) => build.edition === edition) ??
    samePlatform.find((build) => build.edition === 'standard') ??
    editors.find((build) => build.arch === target.arch && build.edition === edition) ??
    editors.find((build) => build.edition === edition) ??
    editors[0] ??
    null
  )
}
