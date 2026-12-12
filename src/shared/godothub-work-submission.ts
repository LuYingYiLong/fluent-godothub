import { z } from 'zod'

export const workSubmissionAssetRoleSchema = z.enum([
  'icon',
  'cover',
  'screenshot',
  'package'
])

export const workSubmissionAssetSchema = z.looseObject({
  id: z.string().min(1),
  role: workSubmissionAssetRoleSchema,
  fileName: z.string(),
  size: z.number().int().nonnegative(),
  contentType: z.string(),
  contentUrl: z.string().optional(),
  source: z.string().optional()
})

export const workSubmissionPackageTargetSchema = z.looseObject({
  platform: z.string().optional(),
  architectures: z.array(z.string()).optional()
})

export const workSubmissionPackageSchema = z.looseObject({
  id: z.string().min(1),
  label: z.string(),
  asset: workSubmissionAssetSchema,
  targets: z.array(workSubmissionPackageTargetSchema)
})

export const workSubmissionSnapshotSchema = z.looseObject({
  sourceLanguage: z.string(),
  title: z.string(),
  shortDescription: z.string(),
  description: z.string(),
  updateNote: z.string(),
  category: z.string(),
  tagIds: z.array(z.string()),
  version: z.string(),
  classificationIds: z.array(z.string()),
  compatibilityRange: z.record(z.string(), z.unknown()),
  presentation: z.looseObject({
    inputMethods: z.array(z.string()).optional(),
    requiredInputMethods: z.array(z.string()).optional(),
    orientation: z.string().optional(),
    screenshotOrientation: z.string().optional()
  }),
  allowLegacyVersions: z.boolean(),
  webThreadSupport: z.boolean(),
  termAgreedVersion: z.string(),
  chinaAvailable: z.boolean(),
  internationalAvailable: z.boolean(),
  chinaPriceCredit: z.number().nonnegative(),
  internationalPriceCredit: z.number().nonnegative(),
  artwork: z.looseObject({
    icon: workSubmissionAssetSchema.nullable(),
    cover: workSubmissionAssetSchema.nullable(),
    screenshots: z.array(workSubmissionAssetSchema)
  }),
  localizations: z.record(z.string(), z.unknown()),
  packages: z.array(workSubmissionPackageSchema)
})

export const workSubmissionSchema = z.looseObject({
  id: z.string().min(1),
  workId: z.string().min(1),
  authorId: z.string(),
  actorId: z.string(),
  actorType: z.string(),
  baseVersion: z.string(),
  editVersion: z.number().int().positive(),
  revision: z.number().int().nonnegative(),
  state: z.string(),
  snapshot: workSubmissionSnapshotSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
  submittedAt: z.number(),
  reviewedAt: z.number(),
  reviewerId: z.string(),
  reviewOpinion: z.string(),
  fingerprint: z.string()
})

export const workSubmissionWorkSchema = z.looseObject({
  id: z.string().min(1),
  category: z.string(),
  status: z.string(),
  title: z.string().optional(),
  short_description: z.string().optional(),
  cover_image: z.string().nullish(),
  cover_url: z.string().nullish(),
  submission_id: z.string().optional(),
  submission_state: z.string().optional(),
  submission_edit_version: z.number().int().positive().optional(),
  submission_revision: z.number().int().nonnegative().optional()
})

export const workSubmissionDetailsResponseSchema = z.looseObject({
  submission: workSubmissionSchema,
  work: workSubmissionWorkSchema
})

export const createWorkSubmissionResponseSchema = workSubmissionDetailsResponseSchema

export const workVersionHistoryChangeSchema = z.looseObject({
  action: z.string().nullish(),
  field: z.string().nullish(),
  old_value: z.unknown().optional(),
  new_value: z.unknown().optional(),
  operator: z.string().nullish(),
  remark: z.string().nullish()
})

export const workVersionHistoryRecordSchema = z.looseObject({
  id: z.string().min(1),
  work: z.string().min(1),
  history_version: z.string(),
  changed_info: z.array(workVersionHistoryChangeSchema),
  created: z.string(),
  updated: z.string(),
  collectionId: z.string().optional(),
  collectionName: z.string().optional()
})

export const workVersionHistoryResponseSchema = z.looseObject({
  items: z.array(workVersionHistoryRecordSchema),
  page: z.number().int().positive(),
  perPage: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative()
})

export const workVersionHistoryOptionsSchema = z.object({
  workId: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-zA-Z0-9_-]+$/u),
  page: z.number().int().positive().max(10000).default(1),
  perPage: z.number().int().min(1).max(100).default(50)
})

export const saveWorkSubmissionRequestSchema = z.object({
  submissionId: z.string().min(1).max(100),
  editVersion: z.number().int().positive(),
  snapshot: workSubmissionSnapshotSchema
})

export const workSubmissionIdSchema = z.string().min(1).max(100)
export const workIdSchema = z.string().min(1).max(100)

export const workStoreIdentifierRequestSchema = z.object({
  workId: workIdSchema,
  identifier: z.string().trim().min(1).max(100),
  previousIdentifier: z.string().max(100)
})

export const workStoreIdentifierResponseSchema = z.looseObject({
  identifier: z.string(),
  nextChangeAt: z.union([z.string(), z.number()]).nullable().optional()
})

export const workSubmissionAssetLookupResponseSchema = z.looseObject({
  asset: workSubmissionAssetSchema.nullable()
})

export const workUploadAssetIpcRequestSchema = z
  .object({
    submissionId: workSubmissionIdSchema,
    role: workSubmissionAssetRoleSchema,
    fileName: z.string().min(1).max(255),
    size: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    contentType: z.string().max(255).default('application/octet-stream'),
    packageKind: z.string().max(100).default(''),
    requestId: z.string().min(1).max(200).optional(),
    filePath: z.string().min(1).optional(),
    bytes: z
      .instanceof(Uint8Array)
      .refine((value) => value.byteLength <= 32 * 1024 * 1024, {
        message: 'In-memory upload files must be 32 MiB or smaller'
      })
      .optional()
  })
  .refine((input) => Boolean(input.filePath) !== (input.bytes !== undefined), {
    message: 'Provide either a native file path or in-memory file bytes'
  })

export type WorkSubmissionAssetRole = z.infer<typeof workSubmissionAssetRoleSchema>
export type WorkSubmissionAsset = z.infer<typeof workSubmissionAssetSchema>
export type WorkSubmissionPackageTarget = z.infer<typeof workSubmissionPackageTargetSchema>
export type WorkSubmissionPackage = z.infer<typeof workSubmissionPackageSchema>
export type WorkSubmissionSnapshot = z.infer<typeof workSubmissionSnapshotSchema>
export type WorkSubmission = z.infer<typeof workSubmissionSchema>
export type CreateWorkSubmissionResponse = z.infer<typeof createWorkSubmissionResponseSchema>
export type WorkSubmissionDetailsResponse = z.infer<typeof workSubmissionDetailsResponseSchema>
export type WorkVersionHistoryChange = z.infer<typeof workVersionHistoryChangeSchema>
export type WorkVersionHistoryRecord = z.infer<typeof workVersionHistoryRecordSchema>
export type WorkVersionHistoryResponse = z.infer<typeof workVersionHistoryResponseSchema>
export type WorkVersionHistoryOptions = z.input<typeof workVersionHistoryOptionsSchema>
export type SaveWorkSubmissionRequest = z.infer<typeof saveWorkSubmissionRequestSchema>
export type WorkStoreIdentifierRequest = z.infer<typeof workStoreIdentifierRequestSchema>
export type WorkStoreIdentifierResponse = z.infer<typeof workStoreIdentifierResponseSchema>
export type WorkUploadAssetIpcRequest = z.infer<typeof workUploadAssetIpcRequestSchema>
