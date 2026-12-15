import type {
  CommunityMedia,
  CommunityMediaUploadRequest,
  CommunityMediaUploadResponse,
  CommunityMediaVariantAccessResponse,
  CreateWorkRatingRequest,
  CreateWorkRatingResponse,
  DeleteWorkRatingResponse
} from '../godothub/community'

export interface CommunityApi {
  createWorkRating(input: CreateWorkRatingRequest): Promise<CreateWorkRatingResponse>
  deleteWorkRating(ratingId: string): Promise<DeleteWorkRatingResponse>
  createMediaUpload(input: CommunityMediaUploadRequest): Promise<CommunityMediaUploadResponse>
  finalizeMediaUpload(uploadId: string): Promise<CommunityMediaUploadResponse>
  getMedia(mediaId: string): Promise<CommunityMedia>
  getMediaVariantAccess(
    mediaId: string,
    variant: string
  ): Promise<CommunityMediaVariantAccessResponse>
}
