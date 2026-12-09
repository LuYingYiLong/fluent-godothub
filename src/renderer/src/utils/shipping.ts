import { getShippingRegions } from '@renderer/api/shipping'
import type { ShippingRegionsResponse } from '../../../shared/godothub-shipping'

function regionName(regions: Record<string, string>, code: string): string {
  const key = code.trim()
  return Object.hasOwn(regions, key) ? regions[key] : key
}

/** 使用已加载的地区字典同步拼接省市区；未知代码保留原值 */
export function formatShippingRegionAddress(
  provinceCode: string,
  cityCode: string,
  districtCode: string,
  regions: ShippingRegionsResponse
): string {
  const names = [
    regionName(regions.province_list, provinceCode),
    regionName(regions.city_list, cityCode),
    regionName(regions.county_list, districtCode)
  ].filter(Boolean)

  // 直辖市的省、市名称可能相同，只合并连续重复项
  return names.filter((name, index) => name !== names[index - 1]).join('')
}

/** 自动读取地区字典，复用主进程的 30 天缓存 */
export async function getShippingRegionAddress(
  provinceCode: string,
  cityCode: string,
  districtCode: string
): Promise<string> {
  if (![provinceCode, cityCode, districtCode].some((code) => code.trim())) return ''
  const regions = await getShippingRegions()
  return formatShippingRegionAddress(provinceCode, cityCode, districtCode, regions)
}
