import { z } from 'zod'

export const shippingAddressSchema = z.object({
  id: z.string().min(1),
  recipient: z.string(),
  phone: z.string(),
  province_code: z.string(),
  city_code: z.string(),
  district_code: z.string(),
  detail: z.string(),
  is_default: z.boolean(),
  province: z.string(),
  city: z.string(),
  district: z.string()
})

export const shippingAddressesResponseSchema = z.object({
  addresses: z.array(shippingAddressSchema)
})

export const shippingAddressIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/)
export const MIN_SHIPPING_ADDRESS_DETAIL_LENGTH = 5

// 新增和 PUT 更新都提交完整表单，不包含服务器生成的 id 和地区名称
export const saveShippingAddressRequestSchema = z.object({
  recipient: z.string().trim().min(1),
  phone: z.string().trim().min(1),
  province_code: z.string().regex(/^\d{6}$/),
  city_code: z.string().regex(/^\d{6}$/),
  district_code: z.string().regex(/^\d{6}$/),
  detail: z.string().trim().min(MIN_SHIPPING_ADDRESS_DETAIL_LENGTH),
  is_default: z.boolean()
})

export const updateShippingAddressRequestSchema = z.object({
  id: shippingAddressIdSchema,
  address: saveShippingAddressRequestSchema
})

export const shippingAddressMutationResponseSchema = shippingAddressesResponseSchema.extend({
  address: shippingAddressSchema
})

export const shippingRegionsResponseSchema = z.object({
  province_list: z.record(z.string(), z.string()),
  city_list: z.record(z.string(), z.string()),
  county_list: z.record(z.string(), z.string())
})

export type ShippingAddress = z.infer<typeof shippingAddressSchema>
export type SaveShippingAddressRequest = z.infer<typeof saveShippingAddressRequestSchema>
export type ShippingAddressMutationResponse = z.infer<typeof shippingAddressMutationResponseSchema>
export type ShippingAddressesResponse = z.infer<typeof shippingAddressesResponseSchema>
export type ShippingRegionsResponse = z.infer<typeof shippingRegionsResponseSchema>
