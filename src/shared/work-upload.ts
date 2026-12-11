import type {
  DeveloperTermsResponse,
  WorkResourceClassificationsResponse,
  WorkUploadTagsResponse
} from './godothub-work-upload'
import type {
  CreateWorkSubmissionResponse,
  SaveWorkSubmissionRequest,
  WorkSubmission,
  WorkSubmissionAsset,
  WorkSubmissionAssetRole,
  WorkStoreIdentifierResponse
} from './godothub-work-submission'

export interface WorkUploadFile {
  name: string
  size: number
  type: string
  arrayBuffer(): Promise<ArrayBuffer>
}

export interface UploadWorkAssetOptions {
  submissionId: string
  role: WorkSubmissionAssetRole
  file: WorkUploadFile
  packageKind?: string
  /** 重试同一个文件时传入相同的请求 ID */
  requestId?: string
}

export type SaveWorkSubmissionOptions = SaveWorkSubmissionRequest

export interface WorkUploadApi {
  getTags(): Promise<WorkUploadTagsResponse>
  getResourceClassifications(): Promise<WorkResourceClassificationsResponse>
  getDeveloperTerms(): Promise<DeveloperTermsResponse>
  createSubmission(): Promise<CreateWorkSubmissionResponse>
  getStoreIdentifier(workId: string): Promise<WorkStoreIdentifierResponse>
  setStoreIdentifier(
    workId: string,
    identifier: string,
    previousIdentifier: string
  ): Promise<WorkStoreIdentifierResponse>
  uploadAsset(options: UploadWorkAssetOptions): Promise<WorkSubmissionAsset>
  saveDraft(options: SaveWorkSubmissionOptions): Promise<WorkSubmission>
}
