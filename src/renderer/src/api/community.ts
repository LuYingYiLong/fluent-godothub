import type {
  CommunityMedia,
  CommunityMediaUploadRequest,
  CommunityMediaUploadResponse,
  CommunityMediaVariantAccessResponse,
  CreateWorkRatingRequest,
  CreateWorkRatingResponse,
  DeleteWorkRatingResponse
} from '@shared/godothub/community'

export function createWorkRating(
  input: CreateWorkRatingRequest
): Promise<CreateWorkRatingResponse> {
  return window.api.community.createWorkRating(input)
}

export function deleteWorkRating(ratingId: string): Promise<DeleteWorkRatingResponse> {
  return window.api.community.deleteWorkRating(ratingId)
}

export function createCommunityMediaUpload(
  input: CommunityMediaUploadRequest
): Promise<CommunityMediaUploadResponse> {
  return window.api.community.createMediaUpload(input)
}

export function finalizeCommunityMediaUpload(
  uploadId: string
): Promise<CommunityMediaUploadResponse> {
  return window.api.community.finalizeMediaUpload(uploadId)
}

export function getCommunityMedia(mediaId: string): Promise<CommunityMedia> {
  return window.api.community.getMedia(mediaId)
}

export function getCommunityMediaVariantAccess(
  mediaId: string,
  variant: string
): Promise<CommunityMediaVariantAccessResponse> {
  return window.api.community.getMediaVariantAccess(mediaId, variant)
}
