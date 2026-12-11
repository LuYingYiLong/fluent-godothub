import type {
  DeveloperTermsResponse,
  WorkResourceClassificationsResponse,
  WorkUploadTagsResponse
} from './godothub-work-upload'

export interface WorkUploadApi {
  getTags(): Promise<WorkUploadTagsResponse>
  getResourceClassifications(): Promise<WorkResourceClassificationsResponse>
  getDeveloperTerms(): Promise<DeveloperTermsResponse>
}
