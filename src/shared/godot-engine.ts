import { z } from 'zod'

/**
 * https://legacy.godothub.com/api/releases.json 返回的是 GitHub Releases API 的数组
 * 每个 release 带有几十个 asset。这里只校验页面需要的字段，其余（author/uploader/body）忽略
 */
export const engineAssetSchema = z.looseObject({
  name: z.string().min(1),
  size: z.number().int().nonnegative(),
  digest: z.string().nullable().optional(),
  browser_download_url: z.url(),
  download_count: z.number().int().nonnegative().catch(0)
})

export const engineReleaseSchema = z.looseObject({
  // 兼容 2.0.4.1 这种四段版本号，以及未来的 beta/rc 通道
  tag_name: z.string().regex(/^\d+(?:\.\d+)*-(?:stable|beta\d*|rc\d*)$/u),
  name: z.string(),
  prerelease: z.boolean().catch(false),
  draft: z.boolean().catch(false),
  published_at: z.string().nullable().catch(null),
  html_url: z.url().optional(),
  assets: z.array(engineAssetSchema)
})

export const engineReleasesResponseSchema = z.array(engineReleaseSchema)

export const engineCatalogRequestSchema = z.object({ force: z.boolean().optional() }).prefault({})

const engineDownloadHttpsUrlSchema = z.url({ protocol: /^https$/ })

export const engineChannelSchema = z.enum(['stable', 'beta', 'rc'])

export const engineDownloadUrlRequestSchema = z.object({
  kind: engineChannelSchema,
  url: engineDownloadHttpsUrlSchema
})

export const engineDownloadUrlSchema = z.looseObject({
  kind: engineChannelSchema,
  source: z.string().min(1),
  url: engineDownloadHttpsUrlSchema
})

export type EngineRelease = z.infer<typeof engineReleaseSchema>
export type EngineAsset = z.infer<typeof engineAssetSchema>
export type EngineDownloadUrl = z.infer<typeof engineDownloadUrlSchema>
export type EngineDownloadUrlRequest = z.infer<typeof engineDownloadUrlRequestSchema>

export type EngineChannel = z.infer<typeof engineChannelSchema>
export type EngineEdition = 'standard' | 'mono'
export type EnginePlatform = 'windows' | 'linux' | 'macos' | 'web' | 'android' | 'source' | 'sdk'
export type EngineArch = 'x86_64' | 'x86_32' | 'arm64' | 'arm32' | 'universal' | 'unknown'
export type EngineArtifactKind =
  | 'editor'
  | 'export_templates'
  | 'headless'
  | 'server'
  | 'web_editor'
  | 'android_editor'
  | 'source'
  | 'sdk'

export interface EngineArtifactDescriptor {
  kind: EngineArtifactKind
  platform: EnginePlatform | null
  arch: EngineArch
  edition: EngineEdition
}

export interface EngineBuild extends EngineArtifactDescriptor {
  version: string
  channel: EngineChannel
  fileName: string
  sizeBytes: number
  sha256: string | null
  url: string
}

export interface EngineReleaseGroup {
  version: string
  channel: EngineChannel
  publishedAt: string | null
  builds: EngineBuild[]
}

export interface EngineCatalog {
  releases: EngineReleaseGroup[]
  latestVersion: string | null
  fetchedAt: string
}

export function parseEngineTag(
  tagName: string
): { version: string; channel: EngineChannel } | null {
  const match = /^(\d+(?:\.\d+)*)-(stable|beta\d*|rc\d*)$/u.exec(tagName.trim())
  if (!match) return null

  const suffix = match[2]
  const channel: EngineChannel = suffix.startsWith('stable')
    ? 'stable'
    : suffix.startsWith('beta')
      ? 'beta'
      : 'rc'

  return { version: match[1], channel }
}

export function parseSha256(digest: string | null | undefined): string | null {
  if (!digest) return null
  const match = /^sha256:([a-f0-9]{64})$/iu.exec(digest.trim())
  return match ? match[1].toLowerCase() : null
}

/**
 * 把 asset 文件名归一到平台、架构、版本类型和产物种类
 * 历史命名不统一（x11 / osx.fat / macos.universal / windows_arm64）
 * 未知文件名返回 null，由调用方跳过
 */
export function classifyEngineAsset(fileName: string): EngineArtifactDescriptor | null {
  const raw = fileName.trim()

  if (/changelog/iu.test(raw) || /^SHA512-SUMS\.txt$/iu.test(raw) || /\.sha256$/iu.test(raw)) {
    return null
  }

  // 非编辑器产物、按需跳过：便携版、性能分析版、XR 编辑器、调试符号、示例工程
  if (
    /(portable|perfetto|native_debug_symbols|horizonos|picoos|better_collada|demos)/iu.test(raw)
  ) {
    return null
  }

  if (/^godot-\d+(?:\.\d+)*[-_]stable\.tar\.xz$/iu.test(raw)) {
    return { kind: 'source', platform: 'source', arch: 'unknown', edition: 'standard' }
  }

  const sdk =
    /^godot-lib\.\d+(?:\.\d+)*[-_.]stable\.(mono\.)?(?:release|template_release)\.aar$/iu.exec(raw)
  if (sdk) {
    return {
      kind: 'sdk',
      platform: 'sdk',
      arch: 'unknown',
      edition: sdk[1] ? 'mono' : 'standard'
    }
  }

  // 老版本（3.x 及更早）tag 与文件名之间用下划线：Godot_v3.6.3_stable_win64.exe.zip
  const binary = /^Godot_v\d+(?:\.\d+)*[-_]stable_(.+)$/iu.exec(raw)
  if (!binary) return null

  const edition: EngineEdition = /(^|[._])mono([._]|$)/iu.test(binary[1]) ? 'mono' : 'standard'
  const normalized = binary[1]
    .toLowerCase()
    .replace(/\./gu, '_')
    .replace(/(^|_)mono(?=_|$)/gu, '')
    .replace(/_+/gu, '_')
    .replace(/^_|_$/gu, '')

  if (normalized === 'export_templates_tpz') {
    return { kind: 'export_templates', platform: null, arch: 'unknown', edition }
  }
  if (normalized === 'web_editor_zip') {
    return { kind: 'web_editor', platform: 'web', arch: 'unknown', edition }
  }
  if (/^android_editor_(apk|aab)$/u.test(normalized)) {
    return { kind: 'android_editor', platform: 'android', arch: 'unknown', edition }
  }
  if (/^(linux_)?headless_64_zip$/u.test(normalized)) {
    return { kind: 'headless', platform: 'linux', arch: 'x86_64', edition }
  }
  if (/^(linux_)?server_64_zip$/u.test(normalized)) {
    return { kind: 'server', platform: 'linux', arch: 'x86_64', edition }
  }

  const linux = /^linux_(x86_64|x86_32|arm64|arm32)_zip$/u.exec(normalized)
  if (linux) {
    return { kind: 'editor', platform: 'linux', arch: linux[1] as EngineArch, edition }
  }

  const x11 = /^x11_(64|32)_zip$/u.exec(normalized)
  if (x11) {
    return {
      kind: 'editor',
      platform: 'linux',
      arch: x11[1] === '64' ? 'x86_64' : 'x86_32',
      edition
    }
  }

  // mono 旧包没有 .exe 后缀：Godot_v3.6.3-stable_mono_win64.zip
  const windows = /^win(32|64)(_exe)?_zip$/u.exec(normalized)
  if (windows) {
    return {
      kind: 'editor',
      platform: 'windows',
      arch: windows[1] === '64' ? 'x86_64' : 'x86_32',
      edition
    }
  }
  if (/^windows_arm64(_exe)?_zip$/u.test(normalized)) {
    return { kind: 'editor', platform: 'windows', arch: 'arm64', edition }
  }

  const macos = /^(macos|osx)[_.]?(universal|fat|32|64)_zip$/u.exec(normalized)
  if (macos) {
    const arch: EngineArch =
      macos[2] === '64' ? 'x86_64' : macos[2] === '32' ? 'x86_32' : 'universal'
    return { kind: 'editor', platform: 'macos', arch, edition }
  }

  return null
}

const KIND_ORDER: Record<EngineArtifactKind, number> = {
  editor: 0,
  export_templates: 1,
  headless: 2,
  server: 3,
  web_editor: 4,
  android_editor: 5,
  sdk: 6,
  source: 7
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

const ARCH_ORDER: EngineArch[] = ['x86_64', 'arm64', 'universal', 'x86_32', 'arm32', 'unknown']

export function compareEngineVersions(a: string, b: string): number {
  const left = a.split('.').map(Number)
  const right = b.split('.').map(Number)
  const length = Math.max(left.length, right.length)

  for (let index = 0; index < length; index += 1) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0)
    if (diff !== 0) return diff
  }

  return 0
}

export function sortEngineReleasesDesc(groups: EngineReleaseGroup[]): EngineReleaseGroup[] {
  return [...groups].sort((a, b) => compareEngineVersions(b.version, a.version))
}

export function compareEngineBuilds(a: EngineBuild, b: EngineBuild): number {
  const kind = KIND_ORDER[a.kind] - KIND_ORDER[b.kind]
  if (kind !== 0) return kind

  const platform =
    PLATFORM_ORDER.indexOf(a.platform ?? 'source') - PLATFORM_ORDER.indexOf(b.platform ?? 'source')
  if (platform !== 0) return platform

  if (a.edition !== b.edition) return a.edition === 'standard' ? -1 : 1

  const arch = ARCH_ORDER.indexOf(a.arch) - ARCH_ORDER.indexOf(b.arch)
  if (arch !== 0) return arch

  return a.fileName.localeCompare(b.fileName)
}

// 校验过的 GitHub release 列表按版本分组的可下载产物，已按版本从新到旧排序
export function normalizeEngineReleases(releases: EngineRelease[]): EngineReleaseGroup[] {
  const groups = new Map<string, EngineReleaseGroup>()

  for (const release of releases) {
    if (release.draft) continue

    const tag = parseEngineTag(release.tag_name)
    if (!tag) continue

    const key = `${tag.version}-${tag.channel}`
    let group = groups.get(key)
    if (!group) {
      group = {
        version: tag.version,
        channel: tag.channel,
        publishedAt: release.published_at,
        builds: []
      }
      groups.set(key, group)
    }

    const target = group
    if (!target.publishedAt) target.publishedAt = release.published_at

    for (const asset of release.assets) {
      const artifact = classifyEngineAsset(asset.name)
      if (!artifact) continue
      if (target.builds.some((build) => build.fileName === asset.name)) continue

      target.builds.push({
        ...artifact,
        version: tag.version,
        channel: tag.channel,
        fileName: asset.name,
        sizeBytes: asset.size,
        sha256: parseSha256(asset.digest),
        url: asset.browser_download_url
      })
    }
  }

  for (const group of groups.values()) {
    group.builds.sort(compareEngineBuilds)
  }

  return sortEngineReleasesDesc([...groups.values()])
}
