import type {
  DeveloperTermsResponse,
  WorkResourceClassificationsResponse,
  WorkUploadTagsResponse
} from '@shared/godothub-work-upload'

export function getWorkUploadTags(): Promise<WorkUploadTagsResponse> {
  return window.api.workUpload.getTags()
}

export function getWorkResourceClassifications(): Promise<WorkResourceClassificationsResponse> {
  return window.api.workUpload.getResourceClassifications()
}

export function getDeveloperTerms(): Promise<DeveloperTermsResponse> {
  return window.api.workUpload.getDeveloperTerms()
}
