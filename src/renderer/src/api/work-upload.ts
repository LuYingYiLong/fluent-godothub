import type {
  WorkSubmissionDetailsResponse,
  WorkVersionHistoryOptions,
  WorkVersionHistoryResponse
} from '@shared/godothub-work-submission'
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

export function getWorkSubmission(workId: string): Promise<WorkSubmissionDetailsResponse> {
  return window.api.workUpload.getSubmission(workId)
}

export function getWorkVersionHistory(
  options: WorkVersionHistoryOptions
): Promise<WorkVersionHistoryResponse> {
  return window.api.workUpload.getVersionHistory(options)
}
